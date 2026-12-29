import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { IMAGE_KEYS } from "@/lib/images";
import { formatTaka } from "@/lib/pricing";
import { DeleteButton, Labeled, Modal, num, Pick } from "./ui";

type ProductRow = Tables<"products"> & { product_sizes: Tables<"product_sizes">[] };
const CATEGORIES = [{ value: "designer", label: "Designer & Niche" }, { value: "middle_eastern", label: "Middle Eastern" }];
const SCENTS = ["Woody", "Oriental", "Fresh", "Gourmand", "Floral"].map((s) => ({ value: s, label: s }));
const DEFAULT_SIZES = [3, 6, 10, 15, 30];
const slugify = (s: string) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80);

interface SizeDraft {
  id: string | null;
  ml: string;
  price: string;
  stock: string;
}
const blank = () => ({
  id: null as string | null,
  name: "",
  slug: "",
  brand: "",
  category: "designer",
  scent_family: "Woody",
  notes: "",
  description: "",
  image_key: "bottle-signature",
  image_url: "",
  is_featured: false,
  is_active: true,
  sizes: DEFAULT_SIZES.map((ml): SizeDraft => ({ id: null, ml: String(ml), price: "", stock: "0" })),
});
type Draft = ReturnType<typeof blank>;

export function ProductsAdmin() {
  const qc = useQueryClient();
  const router = useRouter();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState("");

  const products = useQuery({
    queryKey: ["admin", "products"],
    queryFn: async () => {
      const { data, error: e } = await supabase.from("products").select("*, product_sizes(*)").order("name").order("id");
      if (e) throw e;
      return data as ProductRow[];
    },
  });
  const refresh = async () => {
    await qc.invalidateQueries({ queryKey: ["admin"] });
    await router.invalidate();
  };

  const save = useMutation({
    mutationFn: async (d: Draft) => {
      const url = d.image_url.trim();
      const row = {
        name: d.name.trim(),
        slug: slugify(d.slug || d.name),
        brand: d.brand.trim() || "Qayzan",
        category: d.category,
        scent_family: d.scent_family,
        notes: d.notes.trim(),
        description: d.description.trim(),
        image_key: d.image_key,
        image_url: url || null,
        is_featured: d.is_featured,
        is_active: d.is_active,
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
        const sizeRow = { product_id: id, size_ml: num(s.ml), price: num(s.price), stock: num(s.stock) };
        const { error: e } = s.id ? await supabase.from("product_sizes").update(sizeRow).eq("id", s.id) : await supabase.from("product_sizes").insert(sizeRow);
        if (e) throw e;
      }
    },
    onSuccess: async () => {
      toast.success("Perfume saved");
      setDraft(null);
      await refresh();
    },
    onError: (e: Error) => setError(e.message.includes("duplicate") ? "Another perfume already uses this link name or size." : e.message),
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

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    setError("");
    if (draft.name.trim().length < 2) return setError("Enter the perfume name.");
    const hasSize = draft.sizes.some((s) => num(s.ml) > 0 && num(s.price) > 0);
    if (!hasSize) return setError("Add at least one decant size with a price.");
    if (draft.image_url.trim() && !/^https:\/\//.test(draft.image_url.trim())) return setError("The image link must start with https://");
    save.mutate(draft);
  };
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setDraft((d) => (d ? { ...d, [k]: v } : d));
  const setSize = (i: number, k: keyof Omit<SizeDraft, "id">, v: string) => setDraft((d) => (d ? { ...d, sizes: d.sizes.map((s, j) => (j === i ? { ...s, [k]: v } : s)) } : d));

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">Each perfume is sold in its own decant sizes.</p>
        <button type="button" className="btn" onClick={() => { setError(""); setDraft(blank()); }}>
          New perfume
        </button>
      </div>
      {products.isLoading ? <p className="mt-6 text-sm text-muted-foreground">Loading perfumes…</p> : null}
      {products.error ? <p className="mt-6 text-sm text-destructive">Could not load perfumes.</p> : null}

      <ul className="mt-6 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {products.data?.map((p) => (
          <li key={p.id} className="grid min-w-0 content-start gap-2 border border-border bg-card p-4">
            <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
              <div className="min-w-0">
                <h3 className="truncate font-display text-2xl text-cream">{p.name}</h3>
                <p className="text-xs text-muted-foreground">{p.brand}</p>
              </div>
              {!p.is_active ? <span className="shrink-0 self-start border border-border px-2 py-1 text-[0.62rem] uppercase tracking-[0.18em] text-muted-foreground">Hidden</span> : null}
            </div>
            <p className="text-xs text-muted-foreground">
              {p.product_sizes.length > 0
                ? [...p.product_sizes].sort((a, b) => a.size_ml - b.size_ml).map((s) => `${s.size_ml}ml ${formatTaka(s.price)}`).join(" · ")
                : "No decant sizes"}
            </p>
            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                className="btn-ghost min-h-11 px-3 text-[0.7rem]"
                onClick={() => {
                  setError("");
                  setDraft({
                    id: p.id,
                    name: p.name,
                    slug: p.slug,
                    brand: p.brand,
                    category: p.category,
                    scent_family: p.scent_family,
                    notes: p.notes,
                    description: p.description,
                    image_key: p.image_key,
                    image_url: p.image_url ?? "",
                    is_featured: p.is_featured,
                    is_active: p.is_active,
                    sizes: [...p.product_sizes].sort((a, b) => a.size_ml - b.size_ml).map((s) => ({ id: s.id, ml: String(s.size_ml), price: String(s.price), stock: String(s.stock) })),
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

      <Modal open={draft !== null} onClose={() => setDraft(null)} title={draft?.id ? "Edit perfume" : "New perfume"} description="Prices are in ৳. Sizes left without a price are not sold.">
        {draft ? (
          <form onSubmit={onSubmit} className="grid gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Labeled label="Name">
                <input className="field" maxLength={120} value={draft.name} onChange={(e) => set("name", e.target.value)} />
              </Labeled>
              <Labeled label="Brand">
                <input className="field" maxLength={80} value={draft.brand} onChange={(e) => set("brand", e.target.value)} />
              </Labeled>
              <Labeled label="Collection">
                <Pick label="Collection" value={draft.category} onChange={(v) => set("category", v)} options={CATEGORIES} />
              </Labeled>
              <Labeled label="Scent family">
                <Pick label="Scent family" value={draft.scent_family} onChange={(v) => set("scent_family", v)} options={SCENTS} />
              </Labeled>
            </div>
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
                  <span>Price (৳)</span>
                  <span>Stock</span>
                  <span />
                </div>
                {draft.sizes.map((s, i) => (
                  <div key={i} className="grid grid-cols-[1fr_1fr_1fr_2.75rem] gap-2">
                    <input aria-label={`Size ${i + 1} in ml`} className="field px-2" inputMode="numeric" value={s.ml} onChange={(e) => setSize(i, "ml", e.target.value)} />
                    <input aria-label={`Price for size ${i + 1}`} className="field px-2" inputMode="numeric" value={s.price} onChange={(e) => setSize(i, "price", e.target.value)} />
                    <input aria-label={`Stock for size ${i + 1}`} className="field px-2" inputMode="numeric" value={s.stock} onChange={(e) => setSize(i, "stock", e.target.value)} />
                    <button type="button" aria-label={`Remove size ${i + 1}`} className="grid size-11 place-items-center border border-border text-muted-foreground hover:text-copper" onClick={() => set("sizes", draft.sizes.filter((_, j) => j !== i))}>
                      ×
                    </button>
                  </div>
                ))}
                <button type="button" className="btn-ghost justify-self-start" onClick={() => set("sizes", [...draft.sizes, { id: null, ml: "", price: "", stock: "0" }])}>
                  Add a size
                </button>
              </div>
            </fieldset>

            <div className="grid gap-4 sm:grid-cols-2">
              <Labeled label="Picture">
                <Pick label="Picture" value={draft.image_key} onChange={(v) => set("image_key", v)} options={IMAGE_KEYS.map((k) => ({ value: k, label: k }))} />
              </Labeled>
              <Labeled label="Or picture link" hint="Optional. A link starting with https://">
                <input className="field" type="url" maxLength={500} value={draft.image_url} onChange={(e) => set("image_url", e.target.value)} />
              </Labeled>
            </div>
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
            {error ? (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            ) : null}
            <div className="flex flex-wrap justify-end gap-2">
              <button type="button" className="btn-ghost" onClick={() => setDraft(null)}>
                Cancel
              </button>
              <button type="submit" className="btn" disabled={save.isPending}>
                {save.isPending ? "Saving…" : "Save perfume"}
              </button>
            </div>
          </form>
        ) : null}
      </Modal>
    </div>
  );
}
