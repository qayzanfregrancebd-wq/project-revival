import type { SupabaseClient } from "@supabase/supabase-js";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
import type { ProductDiscount } from "@/lib/discounts";
import { formatTaka, sizeLabel } from "@/lib/pricing";
import { num } from "./ui";
import { matches, NoResults, SearchBar, useSearch } from "./search";
import { brandsOf } from "@/lib/brands";

const KEY = ["admin", "discounts"];
// The generated database types do not include the discount table.
const discounts = () => (supabase as unknown as SupabaseClient).from("product_discounts");

export interface Row {
  brand?: string;
  id: string;
  name: string;
  sizes: { id: string; ml: number; multiplier: number; price: number }[];
  discount: ProductDiscount | undefined;
}

export function DiscountAdmin() {
  const rows = useQuery({
    queryKey: KEY,
    queryFn: async (): Promise<Row[]> => {
      const [p, d] = await Promise.all([
        supabase
          .from("products")
          .select("*, product_sizes(*)")
          .order("created_at"),
        discounts().select("*"),
      ]);
      if (p.error) throw p.error;
      if (d.error) throw d.error;
      const byProduct = new Map((d.data as ProductDiscount[]).map((x) => [x.product_id, x]));
      return p.data.map((r) => ({
        id: r.id,
        name: r.name,
        brand: brandsOf(r).join(", "),
        sizes: r.product_sizes
          .map((s) => ({ id: s.id, ml: s.size_ml, multiplier: (s as { multiplier?: number }).multiplier ?? 1, price: s.price }))
          .sort((a, b) => a.ml - b.ml || a.multiplier - b.multiplier),
        discount: byProduct.get(r.id),
      }));
    },
    refetchOnWindowFocus: false,
  });
  const search = useSearch();
  const visible = (r: Row) => matches(search.query, r.name, r.brand);

  return (
    <div className="grid max-w-4xl gap-4">
      <h2 className="font-display text-3xl text-cream">Product Discount Management</h2>
      {rows.isPending ? <p className="text-sm text-muted-foreground">Loading…</p> : null}
      {rows.isError ? (
        <p role="alert" className="text-sm text-destructive">
          Discounts could not be loaded. Check that the 0009_product_discounts database script has
          been run.
        </p>
      ) : null}
      <SearchBar value={search.term} onChange={search.setTerm} placeholder="Search products by perfume or brand..." />
      {search.query && rows.data && !rows.data.some(visible) ? <NoResults query={search.query} /> : null}
      {rows.data?.map((r) => (
        // Hidden rather than removed, so typed prices survive a search.
        <div key={r.id} hidden={!visible(r)}>
          <DiscountCard row={r} />
        </div>
      ))}
    </div>
  );
}

export function DiscountCard({ row }: { row: Row }) {
  const client = useQueryClient();
  const router = useRouter();
  const [enabled, setEnabled] = useState(row.discount?.enabled ?? false);
  const [percent, setPercent] = useState(String(row.discount?.percent || ""));
  const [original, setOriginal] = useState<Record<string, string>>(() =>
    Object.fromEntries(row.sizes.map((s) => [s.id, String(s.price)])),
  );
  const [manual, setManual] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      row.sizes.map((s) => [s.id, String(row.discount?.manual_prices[s.id] ?? "")]),
    ),
  );
  const [busy, setBusy] = useState(false);

  const pct = num(percent);
  const auto = (id: string) => Math.round((num(original[id] ?? "") * (100 - pct)) / 100);

  async function save(on: boolean) {
    if (pct > 90) return void toast.error("The percentage can be at most 90.");
    const prices: Record<string, number> = {};
    for (const s of row.sizes) {
      const price = num(original[s.id] ?? "");
      if (price <= 0) return void toast.error(`Enter an original price for ${sizeLabel(s.ml, s.multiplier)}.`);
      const typed = manual[s.id] ?? "";
      if (typed === "") continue;
      if (num(typed) <= 0 || num(typed) >= price)
        return void toast.error(`The ${sizeLabel(s.ml, s.multiplier)} discounted price must be below ${formatTaka(price)}.`);
      prices[s.id] = num(typed);
    }
    if (on && pct === 0 && Object.keys(prices).length === 0)
      return void toast.error("Enter a percentage or a discounted price first.");
    setBusy(true);
    try {
      for (const s of row.sizes) {
        const price = num(original[s.id] ?? "");
        if (price === s.price) continue;
        const { data, error } = await supabase
          .from("product_sizes")
          .update({ price })
          .eq("id", s.id)
          .select("id");
        if (error || !data?.length) throw error ?? new Error("price not saved");
      }
      const { data, error } = await discounts()
        .upsert({
          product_id: row.id,
          enabled: on,
          percent: pct,
          manual_prices: prices,
          updated_at: new Date().toISOString(),
        })
        .select("product_id");
      if (error || !data?.length) throw error ?? new Error("discount not saved");
      setEnabled(on);
      toast.success(`${row.name}: ${on ? "discount is on" : "discount is off"}. Saved.`);
      await client.invalidateQueries({ queryKey: KEY });
      await router.invalidate();
    } catch (e) {
      console.error(e);
      toast.error(`${row.name} could not be saved. Check that you are signed in as the admin.`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="grid gap-3 border border-border bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-xl text-cream">{row.name}</h3>
          {row.brand ? <p className="text-xs text-muted-foreground">{row.brand}</p> : null}
        </div>
        <label className="flex min-h-11 items-center gap-3 text-sm text-cream">
          <Switch
            aria-label={`Discount for ${row.name}`}
            checked={enabled}
            disabled={busy || row.sizes.length === 0}
            onCheckedChange={(v) => void save(v)}
          />
          Discount {enabled ? "ON" : "OFF"}
        </label>
      </div>
      {row.sizes.length === 0 ? (
        <p className="text-sm text-muted-foreground">Add decant sizes in Perfumes first.</p>
      ) : null}
      <label className="grid max-w-40 gap-1 text-sm text-muted-foreground">
        Discount %
        <input
          className="field"
          inputMode="numeric"
          aria-label={`Discount percentage for ${row.name}`}
          value={percent}
          onChange={(e) => {
            setPercent(e.target.value);
            setManual({});
          }}
        />
      </label>
      {row.sizes.map((s) => (
        <div
          key={s.id}
          className="grid grid-cols-[3rem_1fr_1fr] items-end gap-2 text-sm text-muted-foreground"
        >
          <span className="pb-3">{sizeLabel(s.ml, s.multiplier)}</span>
          <label className="grid gap-1">
            Original ৳
            <input
              className="field min-w-0"
              inputMode="numeric"
              aria-label={`Original price ${sizeLabel(s.ml, s.multiplier)} ${row.name}`}
              value={original[s.id] ?? ""}
              onChange={(e) => setOriginal((o) => ({ ...o, [s.id]: e.target.value }))}
            />
          </label>
          <label className="grid gap-1">
            Discounted ৳
            <input
              className="field min-w-0"
              inputMode="numeric"
              aria-label={`Discounted price ${sizeLabel(s.ml, s.multiplier)} ${row.name}`}
              placeholder={pct ? `${auto(s.id)} (auto)` : "auto"}
              value={manual[s.id] ?? ""}
              onChange={(e) => setManual((m) => ({ ...m, [s.id]: e.target.value }))}
            />
          </label>
        </div>
      ))}
      <button
        type="button"
        className="btn justify-self-start"
        disabled={busy || row.sizes.length === 0}
        onClick={() => void save(enabled)}
      >
        {busy ? "Saving…" : row.discount ? "Update" : "Save"}
      </button>
    </article>
  );
}
