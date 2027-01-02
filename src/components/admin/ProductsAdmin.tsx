import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { formatTaka, sizeLabel } from "@/lib/pricing";
import { ProductImagesField, type DraftImage } from "./ProductImagesField";
import { FragranceEditor, type ChangeFragrance } from "./FragranceEditor";
import { cleanFragrance, fragranceProblem, isBlank, parseFragrance } from "@/lib/fragrance";
import type { Json } from "@/integrations/supabase/types";
import { DeleteButton, Labeled, Modal, num, Pick } from "./ui";
import { matches, NoResults, SearchBar, useSearch } from "./search";
import { addBrand, allBrands, brandsOf } from "@/lib/brands";
import { BrandInput } from "./BrandInput";
import { GENDER_LABEL, GENDERS, genderOf, type Gender } from "@/lib/gender";

type ProductRow = Tables<"products"> & { product_sizes: Tables<"product_sizes">[]; product_images: Tables<"product_images">[] };
const sortedImages = (p: ProductRow): DraftImage[] =>
  [...p.product_images].sort((a, b) => Number(b.is_primary) - Number(a.is_primary) || a.position - b.position).map((i) => ({ media_id: i.media_id, url: i.url }));
const CATEGORIES = [{ value: "designer", label: "Designer & Niche" }, { value: "middle_eastern", label: "Middle Eastern" }];
const SCENTS = ["Woody", "Oriental", "Fresh", "Gourmand", "Floral"].map((s) => ({ value: s, label: s }));
const DEFAULT_SIZES = [3, 6, 10, 15, 30];
const slugify = (s: string) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80);

interface SizeDraft {
  id: string | null;
  ml: string;
  multiplier: string;
  price: string;
}
const blank = () => ({
  id: null as string | null,
  name: "",
  slug: "",
  brands: [] as string[],
  /** Typed in the brand box and not yet added; saved too, so it is never lost. */
  brandText: "",
  category: "designer",
  scent_family: "Woody",
  gender: null as Gender | null,
  notes: "",
  description: "",
  images: [] as DraftImage[],
  /** A picture link saved before uploads existed; kept until pictures are uploaded. */
  legacy_url: "",
  is_featured: false,
  is_active: true,
  fragrance: parseFragrance(null),
  /** False when the database has no fragrance column yet. */
  fragranceStored: true,
  sizes: DEFAULT_SIZES.map((ml): SizeDraft => ({ id: null, ml: String(ml), multiplier: "1", price: "" })),
});
type Draft = ReturnType<typeof blank>;

export function ProductsAdmin() {
  const qc = useQueryClient();
  const router = useRouter();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState("");
  /** The form as it was opened, to notice unsaved changes. */
  const [opened, setOpened] = useState("");
  const [leaving, setLeaving] = useState(false);
  const [uploads, setUploads] = useState(0);
  const open = (d: Draft) => {
    setError("");
    setLeaving(false);
    setOpened(JSON.stringify(d));
    setDraft(d);
  };
  const requestClose = () => {
    if (draft && (uploads > 0 || JSON.stringify(draft) !== opened)) setLeaving(true);
    else setDraft(null);
  };

  const search = useSearch();
  const products = useQuery({
    queryKey: ["admin", "products"],
    queryFn: async () => {
      const { data, error: e } = await supabase.from("products").select("*, product_sizes(*), product_images(*)").order("name").order("id");
      if (e) throw e;
      return data as ProductRow[];
    },
  });
  const known = allBrands(products.data ?? []);
  const refresh = async () => {
    await qc.invalidateQueries({ queryKey: ["admin"] });
    await router.invalidate();
  };

  const save = useMutation({
    mutationFn: async (d: Draft) => {
      const brands = addBrand(d.brands, d.brandText, known);
      const row = {
        name: d.name.trim(),
        slug: slugify(d.slug || d.name),
        brand: brands[0] ?? "Qayzan",
        brands: brands.length > 0 ? brands : ["Qayzan"],
        category: d.category,
        scent_family: d.scent_family,
        // Left out while unassigned, so editing an older perfume never changes it.
        ...(d.gender ? { gender: d.gender } : {}),
        notes: d.notes.trim(),
        description: d.description.trim(),
        is_featured: d.is_featured,
        is_active: d.is_active,
        // Saved with the perfume in one step. Left out while there is no column for it and nothing to store.
        ...(d.fragranceStored || !isBlank(d.fragrance) ? { fragrance: cleanFragrance(d.fragrance) as unknown as Json } : {}),
      };
      let id = d.id;
      if (id) {
        const { error: e } = await supabase.from("products").update(row).eq("id", id);
        if (e) throw e;
      } else {
        const { data, error: e } = await supabase.from("products").insert(row).select("id").single();
        if (e) throw e;
        id = data.id;
      }
      // The first picture becomes the main one; the database copies it to the shop. An older picture link is left alone until pictures are uploaded.
      if (d.images.length > 0 || !d.legacy_url) {
        const { error: e } = await supabase.rpc("set_product_images", { _product_id: id, _images: d.images.map((i) => ({ media_id: i.media_id ?? "", url: i.url })) });
        if (e) throw e;
      }
      // Sizes with a price are kept; rows left without a price are removed.
      const keep = d.sizes.filter((s) => num(s.ml) > 0 && num(s.price) > 0);
      const keepIds = keep.flatMap((s) => (s.id ? [s.id] : []));
      const { data: existing, error: e1 } = await supabase.from("product_sizes").select("id").eq("product_id", id);
      if (e1) throw e1;
      const gone = existing.map((x) => x.id).filter((x) => !keepIds.includes(x));
      if (gone.length > 0) {
        const { error: e } = await supabase.from("product_sizes").delete().in("id", gone);
        if (e) throw e;
      }
      for (const s of keep) {
        const sizeRow = { product_id: id, size_ml: num(s.ml), multiplier: num(s.multiplier), price: num(s.price) };
        const { error: e } = s.id ? await supabase.from("product_sizes").update(sizeRow).eq("id", s.id) : await supabase.from("product_sizes").insert(sizeRow);
        if (e) throw e;
      }
    },
    onSuccess: async () => {
      toast.success("Perfume saved");
      setDraft(null);
      await refresh();
    },
    onError: (e: Error) => setError(/fragrance.*(column|schema cache)|column.*fragrance/i.test(e.message) ? "The fragrance profile needs a database update first: run database/add_fragrance_profile.sql in Supabase. Nothing was saved." : e.message.includes("duplicate") ? "Another perfume already uses this link name or size." : e.message),
  });
  const del = useMutation({
    mutationFn: async (id: string) => {
      const { error: e } = await supabase.from("products").delete().eq("id", id);
      if (e) throw e;
    },
    onSuccess: async () => {
      toast.success("Perfume deleted");
      await refresh();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const shown = (products.data ?? []).filter((p) => matches(search.query, p.name, ...brandsOf(p)));

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    setError("");
    if (draft.name.trim().length < 2) return setError("Enter the perfume name.");
    if (!draft.id && !draft.gender) return setError("Choose a gender: Male, Female or Unisex.");
    const hasSize = draft.sizes.some((s) => num(s.ml) > 0 && num(s.price) > 0);
    if (!hasSize) return setError("Add at least one decant size with a price.");
    const priced = draft.sizes.filter((s) => num(s.price) > 0 && num(s.ml) > 0);
    if (priced.some((s) => num(s.multiplier) < 1 || num(s.multiplier) > 100)) return setError("Multiplier must be a whole number from 1 to 100.");
    if (new Set(priced.map((s) => `${num(s.ml)}x${num(s.multiplier)}`)).size < priced.length) return setError("Two rows have the same size and multiplier.");
    const problem = fragranceProblem(draft.fragrance);
    if (problem) return setError(problem);
    save.mutate(draft);
  };
  const setFragrance: ChangeFragrance = (update) => setDraft((d) => (d ? { ...d, fragrance: update(d.fragrance) } : d));
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setDraft((d) => (d ? { ...d, [k]: v } : d));
  const setSize = (i: number, k: keyof Omit<SizeDraft, "id">, v: string) => setDraft((d) => (d ? { ...d, sizes: d.sizes.map((s, j) => (j === i ? { ...s, [k]: v } : s)) } : d));

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">Each perfume is sold in its own decant sizes.</p>
        <button type="button" className="btn" onClick={() => open({ ...blank(), fragranceStored: Boolean(products.data?.[0] && "fragrance" in products.data[0]) })}>
          New perfume
        </button>
      </div>
      {products.isLoading ? <p className="mt-6 text-sm text-muted-foreground">Loading perfumes…</p> : null}
      {products.error ? <p className="mt-6 text-sm text-destructive">Could not load perfumes.</p> : null}

      <div className="mt-4">
        <SearchBar value={search.term} onChange={search.setTerm} placeholder="Search perfumes..." />
      </div>
      {products.data && search.query && shown.length === 0 ? <NoResults query={search.query} /> : null}
      <ul className="mt-6 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {shown.map((p) => (
          <li key={p.id} className="grid min-w-0 content-start gap-2 border border-border bg-card p-4">
            <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] gap-3">
              <div className="relative size-14 shrink-0 border border-border bg-secondary">
                {p.image_url ? <img src={p.image_url} alt="" loading="lazy" className="absolute inset-0 size-full object-contain" /> : null}
              </div>
              <div className="min-w-0">
                <h3 className="truncate font-display text-2xl text-cream">{p.name}</h3>
                <p className="text-xs text-muted-foreground">{brandsOf(p).join(", ")} · {genderOf(p.gender) ? GENDER_LABEL[genderOf(p.gender)!] : "Gender not set"} · {p.product_images.length === 0 ? "No pictures" : `${p.product_images.length} picture${p.product_images.length === 1 ? "" : "s"}`}</p>
              </div>
              {!p.is_active ? <span className="shrink-0 self-start border border-border px-2 py-1 text-[0.62rem] uppercase tracking-[0.18em] text-muted-foreground">Hidden</span> : null}
            </div>
            <p className="text-xs text-muted-foreground">
              {p.product_sizes.length > 0
                ? [...p.product_sizes].sort((a, b) => a.size_ml - b.size_ml).map((s) => `${sizeLabel(s.size_ml, (s as { multiplier?: number }).multiplier)} ${formatTaka(s.price)}`).join(" · ")
                : "No decant sizes"}
            </p>
            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                className="btn-ghost min-h-11 px-3 text-[0.7rem]"
                onClick={() => {
                  open({
                    id: p.id,
                    name: p.name,
                    slug: p.slug,
                    brands: brandsOf(p),
                    brandText: "",
                    category: p.category,
                    scent_family: p.scent_family,
                    gender: genderOf(p.gender),
                    notes: p.notes,
                    description: p.description,
                    images: sortedImages(p),
                    legacy_url: p.product_images.length === 0 ? (p.image_url ?? "") : "",
                    is_featured: p.is_featured,
                    is_active: p.is_active,
                    fragrance: parseFragrance((p as { fragrance?: unknown }).fragrance),
                    fragranceStored: "fragrance" in p,
                    sizes: [...p.product_sizes].sort((a, b) => a.size_ml - b.size_ml).map((s) => ({ id: s.id, ml: String(s.size_ml), multiplier: String((s as { multiplier?: number }).multiplier ?? 1), price: String(s.price) })),
                  });
                }}
              >
                Edit
              </button>
              <DeleteButton label={p.name} onConfirm={() => del.mutate(p.id)} />
            </div>
          </li>
        ))}
      </ul>

      <Modal open={draft !== null} onClose={requestClose} title={draft?.id ? "Edit perfume" : "New perfume"} description="Prices are in ৳. Sizes left without a price are not sold. Stock is shared by all sizes: manage it in Inventory.">
        {draft ? (
          <form onSubmit={onSubmit} className="grid gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Labeled label="Name">
                <input className="field" maxLength={120} value={draft.name} onChange={(e) => set("name", e.target.value)} />
              </Labeled>
              <BrandInput brands={draft.brands} typed={draft.brandText} known={known} onBrands={(v) => set("brands", v)} onTyped={(v) => set("brandText", v)} />
              <Labeled label="Collection">
                <Pick label="Collection" value={draft.category} onChange={(v) => set("category", v)} options={CATEGORIES} />
              </Labeled>
              <Labeled label="Scent family">
                <Pick label="Scent family" value={draft.scent_family} onChange={(v) => set("scent_family", v)} options={SCENTS} />
              </Labeled>
            </div>
            <fieldset>
              <legend className="text-xs uppercase tracking-[0.16em] text-muted-foreground">Gender</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {GENDERS.map((g) => (
                  <label key={g} className={`flex min-h-11 cursor-pointer items-center gap-2 border px-4 text-sm has-focus-visible:outline-2 has-focus-visible:outline-copper ${draft.gender === g ? "border-copper bg-copper/10 text-copper" : "border-border text-cream"}`}>
                    <input type="radio" name="gender" className="accent-copper" checked={draft.gender === g} onChange={() => set("gender", g)} />
                    {GENDER_LABEL[g]}
                  </label>
                ))}
              </div>
            </fieldset>
            <Labeled label="Notes" hint="For example: Fresh • Aquatic • Aromatic">
              <input className="field" maxLength={160} value={draft.notes} onChange={(e) => set("notes", e.target.value)} />
            </Labeled>
            <Labeled label="Description">
              <textarea className="field min-h-20" maxLength={1000} value={draft.description} onChange={(e) => set("description", e.target.value)} />
            </Labeled>

            <fieldset>
              <legend className="text-xs uppercase tracking-[0.16em] text-muted-foreground">Decant sizes</legend>
              <div className="mt-2 grid gap-2">
                <div className="grid grid-cols-[1fr_1fr_1fr_2.75rem] gap-2 text-[0.65rem] uppercase tracking-[0.14em] text-muted-foreground">
                  <span>Size (ml)</span>
                  <span>Multiplier (×)</span>
                  <span>Price (৳)</span>
                  <span />
                </div>
                {draft.sizes.map((s, i) => (
                  <div key={i} className="grid grid-cols-[1fr_1fr_1fr_2.75rem] gap-2">
                    <input aria-label={`Size ${i + 1} in ml`} className="field px-2" inputMode="numeric" value={s.ml} onChange={(e) => setSize(i, "ml", e.target.value.replace(/\D/g, ""))} />
                    <input aria-label={`Multiplier for size ${i + 1}`} className="field px-2" inputMode="numeric" maxLength={3} value={s.multiplier} onChange={(e) => setSize(i, "multiplier", e.target.value.replace(/\D/g, ""))} />
                    <input aria-label={`Price for size ${i + 1}`} className="field px-2" inputMode="numeric" value={s.price} onChange={(e) => setSize(i, "price", e.target.value)} />
                    <button type="button" aria-label={`Remove size ${i + 1}`} className="grid size-11 place-items-center border border-border text-muted-foreground hover:text-copper" onClick={() => set("sizes", draft.sizes.filter((_, j) => j !== i))}>
                      ×
                    </button>
                  </div>
                ))}
                <button type="button" className="btn-ghost justify-self-start" onClick={() => set("sizes", [...draft.sizes, { id: null, ml: "", multiplier: "1", price: "" }])}>
                  Add a size
                </button>
              </div>
            </fieldset>

            <ProductImagesField images={draft.images} onChange={(next) => set("images", next)} />
            {draft.legacy_url && draft.images.length === 0 ? <p className="text-xs text-muted-foreground">This perfume still uses an older picture link. Adding a picture replaces it.</p> : null}
            <div className="flex flex-wrap gap-x-8 gap-y-2">
              <label className="flex min-h-11 items-center gap-3 text-sm text-cream">
                <Switch checked={draft.is_active} onCheckedChange={(on) => set("is_active", on)} aria-label="Visible in the shop" />
                Visible in the shop
              </label>
              <label className="flex min-h-11 items-center gap-3 text-sm text-cream">
                <Switch checked={draft.is_featured} onCheckedChange={(on) => set("is_featured", on)} aria-label="Show in Most Loved Scents" />
                Show in Most Loved Scents
              </label>
            </div>
            <FragranceEditor key={draft.id ?? "new"} value={draft.fragrance} onChange={setFragrance} onBusy={(n) => setUploads((u) => u + n)} />
            {!draft.fragranceStored ? <p className="text-xs text-copper">To save the fragrance profile, first run database/add_fragrance_profile.sql in Supabase.</p> : null}
            {error ? (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            ) : null}
            {leaving ? (
              <div role="alert" className="flex flex-wrap items-center justify-end gap-2 border border-destructive p-3 text-sm text-cream">
                <span className="mr-auto">You have unsaved changes.</span>
                <button type="button" className="btn-ghost" onClick={() => setLeaving(false)}>
                  Keep editing
                </button>
                <button type="button" className="btn-ghost" onClick={() => setDraft(null)}>
                  Discard changes
                </button>
              </div>
            ) : null}
            <div className="flex flex-wrap justify-end gap-2">
              <button type="button" className="btn-ghost" onClick={requestClose}>
                Cancel
              </button>
              <button type="submit" className="btn" disabled={save.isPending || uploads > 0}>
                {uploads > 0 ? "Uploading picture…" : save.isPending ? "Saving…" : "Save perfume"}
              </button>
            </div>
          </form>
        ) : null}
      </Modal>
    </div>
  );
}
