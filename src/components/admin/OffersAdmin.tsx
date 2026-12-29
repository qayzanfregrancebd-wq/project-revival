import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { DeleteButton, Labeled, Modal, num, Pick } from "./ui";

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
  discount_type: "percentage",
  discount_value: "10",
  coupon_code: "",
  min_order_amount: "0",
  starts_at: toLocal(new Date().toISOString()),
  ends_at: "",
  is_active: true,
  productIds: [] as string[],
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
      if (e) throw e;
      return data as OfferRow[];
    },
  });
  const products = useQuery({
    queryKey: ["admin", "product-names"],
    queryFn: async () => {
      const { data, error: e } = await supabase.from("products").select("id, name, brand").order("name").order("id");
      if (e) throw e;
      return data;
    },
  });
  const refresh = async () => {
    await qc.invalidateQueries({ queryKey: ["admin"] });
    await router.invalidate();
  };

  const save = useMutation({
    mutationFn: async (d: Draft) => {
      const row = {
        title: d.title.trim(),
        description: d.description.trim(),
        offer_type: d.offer_type,
        discount_type: d.discount_type,
        discount_value: d.offer_type === "free_delivery" ? 0 : num(d.discount_value),
        coupon_code: d.coupon_code.trim() ? d.coupon_code.trim().toUpperCase() : null,
        min_order_amount: num(d.min_order_amount),
        starts_at: fromLocal(d.starts_at) ?? new Date().toISOString(),
        ends_at: fromLocal(d.ends_at),
        is_active: d.is_active,
      };
      let id = d.id;
      if (id) {
        const { error: e } = await supabase.from("offers").update(row).eq("id", id);
        if (e) throw e;
        const { error: e2 } = await supabase.from("offer_products").delete().eq("offer_id", id);
        if (e2) throw e2;
      } else {
        const { data, error: e } = await supabase.from("offers").insert(row).select("id").single();
        if (e) throw e;
        id = data.id;
      }
      const links = d.offer_type === "free_delivery" ? [] : d.productIds.map((product_id) => ({ offer_id: id, product_id }));
      if (links.length > 0) {
        const { error: e } = await supabase.from("offer_products").insert(links);
        if (e) throw e;
      }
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

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    setError("");
    if (draft.title.trim().length < 3) return setError("Give the offer a title.");
    if (draft.offer_type !== "free_delivery" && num(draft.discount_value) <= 0) return setError("Enter a discount above 0.");
    if (draft.discount_type === "percentage" && num(draft.discount_value) > 100) return setError("A percentage cannot be above 100.");
    if (draft.offer_type === "combo" && draft.productIds.length < 2) return setError("Pick at least two perfumes for a combo.");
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

      <ul className="mt-6 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {offers.data?.map((o) => {
          const status = offerStatus(o, now);
          return (
            <li key={o.id} data-testid="admin-offer" className="grid min-w-0 content-start gap-3 border border-border bg-card p-4">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                <div className="min-w-0">
                  <h3 className="font-display text-2xl leading-tight text-cream">{o.title}</h3>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {TYPES.find((t) => t.value === o.offer_type)?.label} ·{" "}
                    {o.offer_type === "free_delivery" ? "Free delivery" : o.discount_type === "percentage" ? `${o.discount_value}% off` : `৳${o.discount_value} off`}
                    {o.coupon_code ? ` · Code ${o.coupon_code}` : ""}
                  </p>
                </div>
                <span className={`shrink-0 border px-2 py-1 text-[0.62rem] uppercase tracking-[0.18em] ${status === "Live" ? "border-copper text-copper" : "border-border text-muted-foreground"}`}>{status}</span>
              </div>
              <p className="text-xs text-muted-foreground">
                {new Date(o.starts_at).toLocaleDateString()} → {o.ends_at ? new Date(o.ends_at).toLocaleDateString() : "no end date"} · {o.offer_products.length || "All"} perfume{o.offer_products.length === 1 ? "" : "s"}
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
                      setDraft({
                        id: o.id,
                        title: o.title,
                        description: o.description,
                        offer_type: o.offer_type,
                        discount_type: o.discount_type,
                        discount_value: String(o.discount_value),
                        coupon_code: o.coupon_code ?? "",
                        min_order_amount: String(o.min_order_amount),
                        starts_at: toLocal(o.starts_at),
                        ends_at: toLocal(o.ends_at),
                        is_active: o.is_active,
                        productIds: o.offer_products.map((x) => x.product_id),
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
                  <Pick label="Discount type" value={draft.discount_type} onChange={(v) => set("discount_type", v)} options={[{ value: "percentage", label: "Percentage (%)" }, { value: "fixed", label: "Fixed amount (৳)" }]} />
                </Labeled>
              ) : null}
              {draft.offer_type !== "free_delivery" ? (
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
            {draft.offer_type !== "free_delivery" ? (
              <fieldset>
                <legend className="text-xs uppercase tracking-[0.16em] text-muted-foreground">
                  Perfumes {draft.offer_type === "combo" ? "(pick the set)" : "(none ticked = all perfumes)"}
                </legend>
                <div className="mt-2 grid max-h-56 gap-1 overflow-y-auto border border-border p-2 sm:grid-cols-2" data-lenis-prevent>
                  {products.data?.map((p) => {
                    const on = draft.productIds.includes(p.id);
                    return (
                      <label key={p.id} className="flex min-h-11 cursor-pointer items-center gap-3 px-2 text-sm text-cream">
                        <input type="checkbox" className="size-4 accent-(--copper)" checked={on} onChange={() => set("productIds", on ? draft.productIds.filter((x) => x !== p.id) : [...draft.productIds, p.id])} />
                        <span className="min-w-0 truncate">
                          {p.name} <span className="text-muted-foreground">· {p.brand}</span>
                        </span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            ) : null}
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
              <button type="submit" className="btn" disabled={save.isPending}>
                {save.isPending ? "Saving…" : "Save offer"}
              </button>
            </div>
          </form>
        ) : null}
      </Modal>
    </div>
  );
}
