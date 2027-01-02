import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { imageLinkProblem } from "@/lib/image-rules";
import { uploadImage } from "@/lib/media";
import { DeleteButton, Labeled, Modal, num, Pick } from "./ui";
import { matches, NoResults, SearchBar, useSearch } from "./search";

type OfferRow = Tables<"offers"> & { offer_products: { product_id: string }[] };

const TYPES = [
  { value: "discount", label: "Discount" },
  { value: "combo", label: "Combo (buy the set together)" },
  { value: "decant", label: "Decant deal" },
  { value: "free_delivery", label: "Free delivery" },
];
const toLocal = (iso: string | null) => {
  if (!iso) return "";
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};
const fromLocal = (v: string) => (v ? new Date(v).toISOString() : null);

export function offerStatus(o: Pick<Tables<"offers">, "is_active" | "starts_at" | "ends_at">, now: number) {
  if (!o.is_active) return "Off";
  if (o.ends_at && Date.parse(o.ends_at) <= now) return "Expired";
  if (Date.parse(o.starts_at) > now) return "Scheduled";
  return "Live";
}

const blank = () => ({
  id: null as string | null,
  title: "",
  description: "",
  offer_type: "discount",
  discount_type: "none",
  discount_value: "10",
  coupon_code: "",
  min_order_amount: "0",
  starts_at: toLocal(new Date().toISOString()),
  ends_at: "",
  is_active: true,
  poster_url: "",
  poster_alt: "",
  poster_order: "0",
  link_url: "",
  /** An offer made before posters may be saved without one. */
  needsPoster: true,
});
type Draft = ReturnType<typeof blank>;

export function OffersAdmin() {
  const qc = useQueryClient();
  const router = useRouter();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState("");

  const offers = useQuery({
    queryKey: ["admin", "offers"],
    queryFn: async () => {
      const { data, error: e } = await supabase.from("offers").select("*, offer_products(product_id)").order("created_at", { ascending: false }).order("id");
      data?.sort((x, y) => (x.poster_order ?? 0) - (y.poster_order ?? 0));
      if (e) throw e;
      return data as OfferRow[];
    },
  });
  const search = useSearch();
  const perfumes = useQuery({
    queryKey: ["admin", "product-names"],
    queryFn: async () => {
      const { data, error: e } = await supabase.from("products").select("id, name, slug");
      if (e) throw e;
      return data;
    },
  });
  const refresh = async () => {
    await qc.invalidateQueries({ queryKey: ["admin"] });
    await router.invalidate();
  };

  const [source, setSource] = useState<"upload" | "url">("upload");
  const [uploading, setUploading] = useState(false);
  const [loaded, setLoaded] = useState<{ url: string; ok: boolean } | null>(null);
  const url = draft?.poster_url.trim() ?? "";
  const urlProblem = url && !url.startsWith("/api/media/") ? imageLinkProblem(url) : null;
  const upload = async (file?: File) => {
    if (!file) return;
    setUploading(true);
    setError("");
    try {
      const picture = await uploadImage(file, "posters");
      setDraft((d) => (d ? { ...d, poster_url: picture.url } : d));
    } catch (e) {
      setError(e instanceof Error ? e.message : "The upload failed.");
    }
    setUploading(false);
  };

  const save = useMutation({
    mutationFn: async (d: Draft) => {
      const row = {
        title: d.title.trim(),
        description: d.description.trim(),
        offer_type: d.offer_type,
        // "No discount" is a value of 0: the poster is shown and no price changes.
        discount_type: d.discount_type === "fixed" ? "fixed" : "percentage",
        discount_value: d.offer_type === "free_delivery" || d.discount_type === "none" ? 0 : num(d.discount_value),
        poster_url: d.poster_url.trim() || null,
        poster_alt: d.poster_alt.trim(),
        poster_order: num(d.poster_order),
        link_url: d.link_url.trim() || null,
        coupon_code: d.coupon_code.trim() ? d.coupon_code.trim().toUpperCase() : null,
        min_order_amount: num(d.min_order_amount),
        starts_at: fromLocal(d.starts_at) ?? new Date().toISOString(),
        ends_at: fromLocal(d.ends_at),
        is_active: d.is_active,
      };
      const { data, error: e } = d.id
        ? await supabase.from("offers").update(row).eq("id", d.id).select("id")
        : await supabase.from("offers").insert(row).select("id");
      if (e) throw e;
      if (!data?.length) throw new Error("That did not save. Check that you are signed in as the store admin.");
    },
    onSuccess: async () => {
      toast.success("Offer saved");
      setDraft(null);
      await refresh();
    },
    onError: (e: Error) => setError(e.message),
  });
  const toggle = useMutation({
    mutationFn: async (v: { id: string; on: boolean }) => {
      const { error: e } = await supabase.from("offers").update({ is_active: v.on }).eq("id", v.id);
      if (e) throw e;
    },
    onSuccess: refresh,
    onError: (e: Error) => toast.error(e.message),
  });
  const del = useMutation({
    mutationFn: async (id: string) => {
      const { error: e } = await supabase.from("offers").delete().eq("id", id);
      if (e) throw e;
    },
    onSuccess: async () => {
      toast.success("Offer deleted");
      await refresh();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  // Related perfumes: the ones linked to the offer, or the one its poster opens.
  const shown = (offers.data ?? []).filter((o) => {
    const related = (perfumes.data ?? []).filter((p) => o.offer_products.some((x) => x.product_id === p.id) || o.link_url?.endsWith(`/product/${p.slug}`));
    return matches(search.query, o.title, ...related.map((p) => p.name));
  });

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    setError("");
    if (draft.title.trim().length < 3) return setError("Give the offer a title.");
    if (draft.offer_type !== "free_delivery" && draft.discount_type !== "none" && num(draft.discount_value) <= 0) return setError("Enter a discount above 0, or choose No discount.");
    if (draft.discount_type === "percentage" && num(draft.discount_value) > 100) return setError("A percentage cannot be above 100.");
    if (draft.needsPoster && !url) return setError("Add a poster image.");
    if (urlProblem) return setError(urlProblem);
    if (url && !(loaded?.url === url && loaded.ok)) return setError("The poster picture has not loaded. Use a link that opens the image itself.");
    const link = draft.link_url.trim();
    if (link && !/^(https:\/\/|\/($|[^/]))/.test(link)) return setError("The link must start with https:// or be a page such as /shop.");
    if (draft.ends_at && draft.starts_at && new Date(draft.ends_at) <= new Date(draft.starts_at)) return setError("The end date must be after the start date.");
    save.mutate(draft);
  };
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setDraft((d) => (d ? { ...d, [k]: v } : d));
  const now = Date.now();

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">Expired or switched-off offers stay here but are hidden from customers.</p>
        <button type="button" className="btn" onClick={() => { setError(""); setDraft(blank()); }}>
          New offer
        </button>
      </div>

      {offers.isLoading ? <p className="mt-6 text-sm text-muted-foreground">Loading offers…</p> : null}
      {offers.error ? <p className="mt-6 text-sm text-destructive">Could not load offers.</p> : null}
      {offers.data?.length === 0 ? <p className="mt-6 border border-dashed border-border p-8 text-center text-sm text-muted-foreground">No offers yet. Create your first one.</p> : null}

      <div className="mt-4">
        <SearchBar value={search.term} onChange={search.setTerm} placeholder="Search offers..." />
      </div>
      {offers.data && search.query && shown.length === 0 ? <NoResults query={search.query} /> : null}
      <ul className="mt-6 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {shown.map((o) => {
          const status = offerStatus(o, now);
          return (
            <li key={o.id} data-testid="admin-offer" className="grid min-w-0 content-start gap-3 border border-border bg-card p-4">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                <div className="min-w-0">
                  <h3 className="font-display text-2xl leading-tight text-cream">{o.title}</h3>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {TYPES.find((t) => t.value === o.offer_type)?.label} ·{" "}
                    {o.offer_type === "free_delivery" ? "Free delivery" : o.discount_value === 0 ? "No discount" : o.discount_type === "percentage" ? `${o.discount_value}% off` : `৳${o.discount_value} off`}
                    {o.poster_url ? ` · Order ${o.poster_order}` : ""}
                    {o.coupon_code ? ` · Code ${o.coupon_code}` : ""}
                  </p>
                </div>
                <span className={`shrink-0 border px-2 py-1 text-[0.62rem] uppercase tracking-[0.18em] ${status === "Live" ? "border-copper text-copper" : "border-border text-muted-foreground"}`}>{status}</span>
              </div>
              {o.poster_url ? <img src={o.poster_url} alt={o.poster_alt || o.title} className="h-auto w-full rounded-xl" /> : null}
              <p className="text-xs text-muted-foreground">
                {new Date(o.starts_at).toLocaleDateString()} → {o.ends_at ? new Date(o.ends_at).toLocaleDateString() : "no end date"} · {o.offer_products.length ? `${o.offer_products.length} perfume${o.offer_products.length === 1 ? "" : "s"}` : o.discount_value > 0 || o.offer_type === "free_delivery" ? "Whole shop" : "Poster only"}
                {o.is_sample ? " · Sample" : ""}
              </p>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="flex min-h-11 items-center gap-2 text-sm text-cream">
                  <Switch checked={o.is_active} onCheckedChange={(on) => toggle.mutate({ id: o.id, on })} aria-label={`Turn ${o.title} on or off`} />
                  {o.is_active ? "On" : "Off"}
                </label>
                <span className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    className="btn-ghost min-h-11 px-3 text-[0.7rem]"
                    onClick={() => {
                      setError("");
                      setSource(o.poster_url?.startsWith("https://") ? "url" : "upload");
                      setDraft({
                        id: o.id,
                        title: o.title,
                        description: o.description,
                        offer_type: o.offer_type,
                        discount_type: o.discount_value === 0 ? "none" : o.discount_type,
                        discount_value: String(o.discount_value || 10),
                        coupon_code: o.coupon_code ?? "",
                        min_order_amount: String(o.min_order_amount),
                        starts_at: toLocal(o.starts_at),
                        ends_at: toLocal(o.ends_at),
                        is_active: o.is_active,
                        poster_url: o.poster_url ?? "",
                        poster_alt: o.poster_alt ?? "",
                        poster_order: String(o.poster_order ?? 0),
                        link_url: o.link_url ?? "",
                        needsPoster: Boolean(o.poster_url),
                      });
                    }}
                  >
                    Edit
                  </button>
                  <DeleteButton label={o.title} onConfirm={() => del.mutate(o.id)} />
                </span>
              </div>
            </li>
          );
        })}
      </ul>

      <Modal open={draft !== null} onClose={() => setDraft(null)} title={draft?.id ? "Edit offer" : "New offer"} description="Customers see an offer only while it is on and between its start and end date.">
        {draft ? (
          <form onSubmit={onSubmit} className="grid gap-4">
            <Labeled label="Title">
              <input className="field" maxLength={120} value={draft.title} onChange={(e) => set("title", e.target.value)} />
            </Labeled>
            <Labeled label="Description">
              <textarea className="field min-h-20" maxLength={500} value={draft.description} onChange={(e) => set("description", e.target.value)} />
            </Labeled>
            <div className="grid gap-4 sm:grid-cols-2">
              <Labeled label="Kind of offer">
                <Pick label="Kind of offer" value={draft.offer_type} onChange={(v) => set("offer_type", v)} options={TYPES} />
              </Labeled>
              {draft.offer_type !== "free_delivery" ? (
                <Labeled label="Discount type">
                  <Pick label="Discount type" value={draft.discount_type} onChange={(v) => set("discount_type", v)} options={[{ value: "none", label: "No discount (poster only)" }, { value: "percentage", label: "Percentage (%)" }, { value: "fixed", label: "Fixed amount (৳)" }]} />
                </Labeled>
              ) : null}
              {draft.offer_type !== "free_delivery" && draft.discount_type !== "none" ? (
                <Labeled label={draft.discount_type === "percentage" ? "Percent off" : "Amount off (৳)"}>
                  <input className="field" inputMode="numeric" value={draft.discount_value} onChange={(e) => set("discount_value", e.target.value)} />
                </Labeled>
              ) : null}
              <Labeled label="Coupon code (optional)" hint="Leave empty to apply the offer automatically.">
                <input className="field uppercase" maxLength={40} value={draft.coupon_code} onChange={(e) => set("coupon_code", e.target.value)} />
              </Labeled>
              <Labeled label="Minimum order (৳)">
                <input className="field" inputMode="numeric" value={draft.min_order_amount} onChange={(e) => set("min_order_amount", e.target.value)} />
              </Labeled>
              <Labeled label="Starts">
                <input className="field" type="datetime-local" value={draft.starts_at} onChange={(e) => set("starts_at", e.target.value)} />
              </Labeled>
              <Labeled label="Ends" hint="Leave empty for no end date.">
                <input className="field" type="datetime-local" value={draft.ends_at} onChange={(e) => set("ends_at", e.target.value)} />
              </Labeled>
            </div>
            {draft.offer_type === "free_delivery" ? (
              <p className="text-sm text-copper">This gives free delivery on every order that reaches the minimum.</p>
            ) : draft.discount_type !== "none" ? (
              <p className="text-sm text-copper">This discount changes prices on every perfume (an older offer keeps its own perfumes).</p>
            ) : null}
            <fieldset className="grid gap-3 border border-border p-3">
              <legend className="px-1 text-xs uppercase tracking-[0.16em] text-muted-foreground">Offer Poster Image</legend>
              <div className="flex flex-wrap gap-2">
                <button type="button" aria-pressed={source === "upload"} className={source === "upload" ? "btn" : "btn-ghost"} onClick={() => setSource("upload")}>Upload Image</button>
                <button type="button" aria-pressed={source === "url"} className={source === "url" ? "btn" : "btn-ghost"} onClick={() => setSource("url")}>Image URL</button>
              </div>
              {source === "upload" ? (
                <Labeled label={url ? "Replace with a file" : "Choose a file"} hint="JPG, PNG or WebP, up to 5 MB.">
                  <input type="file" accept="image/jpeg,image/png,image/webp" className="text-sm" disabled={uploading} onChange={(e) => { void upload(e.target.files?.[0]); e.target.value = ""; }} />
                </Labeled>
              ) : (
                <Labeled label="Poster image URL">
                  <input type="url" className="field" placeholder="https://res.cloudinary.com/…" value={draft.poster_url} onChange={(e) => set("poster_url", e.target.value)} />
                </Labeled>
              )}
              {uploading ? <p role="status" className="text-sm text-copper">Uploading…</p> : null}
              {urlProblem ? <p role="alert" className="text-sm text-destructive">{urlProblem}</p> : null}
              {url && !urlProblem ? (
                <>
                  <img key={url} src={url} alt="Poster preview" className="h-auto w-full max-w-xs rounded-xl" onLoad={() => setLoaded({ url, ok: true })} onError={() => setLoaded({ url, ok: false })} />
                  {loaded?.url === url && !loaded.ok ? <p role="alert" className="text-sm text-destructive">This picture could not load.</p> : null}
                  <button type="button" className="btn-ghost justify-self-start" onClick={() => set("poster_url", "")}>Remove image</button>
                </>
              ) : null}
              <Labeled label="Poster Alt Text" hint="Describes the poster for visitors who cannot see it.">
                <input className="field" maxLength={200} value={draft.poster_alt} onChange={(e) => set("poster_alt", e.target.value)} />
              </Labeled>
              <Labeled label="Poster Display Order" hint="Smaller numbers show first.">
                <input className="field" inputMode="numeric" value={draft.poster_order} onChange={(e) => set("poster_order", e.target.value)} />
              </Labeled>
              <Labeled label="Destination link (optional)" hint="For example /shop. Empty: a click shows the offer details.">
                <input className="field" value={draft.link_url} onChange={(e) => set("link_url", e.target.value)} />
              </Labeled>
            </fieldset>
            <label className="flex min-h-11 items-center gap-3 text-sm text-cream">
              <Switch checked={draft.is_active} onCheckedChange={(on) => set("is_active", on)} aria-label="Offer is on" />
              Offer is on
            </label>
            {error ? (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            ) : null}
            <div className="flex flex-wrap justify-end gap-2">
              <button type="button" className="btn-ghost" onClick={() => setDraft(null)}>
                Cancel
              </button>
              <button type="submit" className="btn" disabled={save.isPending || uploading}>
                {save.isPending ? "Saving…" : "Save offer"}
              </button>
            </div>
          </form>
        ) : null}
      </Modal>
    </div>
  );
}
