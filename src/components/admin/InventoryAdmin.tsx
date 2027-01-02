import type { SupabaseClient } from "@supabase/supabase-js";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import {
  adjustStock,
  adminInventory,
  restock,
  setReserve,
  type InventoryRow,
} from "@/lib/inventory";
import { sizeLabel } from "@/lib/pricing";
import { Labeled, Modal } from "./ui";
import { matches, NoResults, SearchBar, useSearch } from "./search";
import { brandsOf } from "@/lib/brands";

const TYPES: Record<string, string> = {
  initial: "Initial stock",
  sale: "Decant sale",
  restock: "Restock",
  adjustment: "Manual adjustment",
  reserve_change: "Reserve changed",
  cancel_restore: "Order restored",
};
const whole = (v: string) => (/^\d+$/.test(v.trim()) ? Number(v) : null);

const STATUS = [
  ["all", "All"],
  ["in", "In stock"],
  ["some", "Some sizes out"],
  ["out", "Out of stock"],
] as const;

export function InventoryAdmin() {
  const [open, setOpen] = useState<string | null>(null);
  const rows = useQuery({
    queryKey: ["admin", "inventory"],
    queryFn: () => adminInventory(supabase),
    refetchInterval: 15_000,
  });
  const options = useQuery({
    queryKey: ["admin", "inventory-sizes"],
    refetchInterval: 15_000,
    queryFn: async () => {
      const { data, error } = await supabase.from("product_sizes").select("*");
      if (error) throw error;
      return (data as { id: string; product_id: string; size_ml: number; multiplier?: number }[]).sort((a, b) => a.size_ml - b.size_ml || (a.multiplier ?? 1) - (b.multiplier ?? 1));
    },
  });
  const search = useSearch();
  const [status, setStatus] = useState("all");
  const brands = useQuery({
    queryKey: ["admin", "inventory-brands"],
    queryFn: async () => {
      const { data, error } = await supabase.from("products").select("*");
      if (error) throw error;
      return new Map(data.map((p) => [p.id, brandsOf(p).join(" ")]));
    },
  });
  const current = rows.data?.find((r) => r.product_id === open) ?? null;

  if (rows.isLoading || options.isLoading) return <p className="text-sm text-muted-foreground">Loading inventory…</p>;
  if (options.error) return <p role="alert" className="text-sm text-destructive">Could not load sizes.</p>;
  if (rows.error)
    return (
      <p role="alert" className="text-sm text-destructive">
        Could not load inventory: {rows.error.message}
      </p>
    );

  const statusOf = (r: InventoryRow) => {
    const sellable = r.physical_ml - r.reserve_ml - r.waiting_ml;
    const mls = (options.data ?? []).filter((s) => s.product_id === r.product_id).map((s) => s.size_ml);
    const fits = mls.filter((ml) => ml <= sellable).length;
    return fits === 0 ? "out" : fits < mls.length ? "some" : "in";
  };
  const shown = (rows.data ?? []).filter(
    (r) => (status === "all" || statusOf(r) === status) && matches(search.query, r.name, brands.data?.get(r.product_id), STATUS.find(([v]) => v === statusOf(r))?.[1]),
  );

  return (
    <div>
      <p className="text-sm text-muted-foreground">
        One stock per perfume, shared by every decant size. A pending order holds its ml, which is deducted when you confirm.
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <SearchBar value={search.term} onChange={search.setTerm} placeholder="Search inventory..." />
        <div className="flex flex-wrap gap-2" role="group" aria-label="Stock status">
          {STATUS.map(([value, label]) => (
            <button key={value} type="button" aria-pressed={status === value} className={`min-h-11 border px-3 text-xs ${status === value ? "border-copper text-copper" : "border-border text-muted-foreground"}`} onClick={() => setStatus(value)}>
              {label}
            </button>
          ))}
        </div>
      </div>
      {shown.length === 0 && (search.query || status !== "all") ? <NoResults query={search.query || STATUS.find(([v]) => v === status)![1]} /> : null}
      <ul className="mt-6 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {shown.map((r) => {
          const sellable = Math.max(r.physical_ml - r.reserve_ml - r.waiting_ml, 0);
          const sizes = (options.data ?? []).filter((s) => s.product_id === r.product_id).map((s) => ({ id: s.id, label: sizeLabel(s.size_ml, s.multiplier), ok: s.size_ml <= sellable }));
          const available = sizes.filter((s) => s.ok);
          const tone =
            available.length === 0
              ? "text-destructive"
              : available.length < sizes.length
                ? "text-copper"
                : "text-cream";
          return (
            <li
              key={r.product_id}
              className="grid min-w-0 content-start gap-3 border border-border bg-card p-4"
            >
              <h3 className="truncate font-display text-2xl text-cream">{r.name}</h3>
              <dl className="grid grid-cols-4 gap-2 text-xs text-muted-foreground">
                <div>
                  <dt>Physical</dt>
                  <dd className="price text-xl text-cream">{r.physical_ml}ml</dd>
                </div>
                <div>
                  <dt>Reserve</dt>
                  <dd className="price text-xl text-cream">{r.reserve_ml}ml</dd>
                </div>
                <div>
                  <dt>Pending</dt>
                  <dd className="price text-xl text-cream">{r.waiting_ml}ml</dd>
                </div>
                <div>
                  <dt>Sellable</dt>
                  <dd className={`price text-xl ${tone}`}>{sellable}ml</dd>
                </div>
              </dl>
              <ul className="flex flex-wrap gap-2 text-xs">
                {sizes.map((z) => (
                  <li key={z.id} className={`border px-2 py-1 ${z.ok ? "border-copper/60 text-cream" : "border-destructive/60 text-destructive"}`}>
                    {z.label}: {z.ok ? "Available" : "Out of stock"}
                  </li>
                ))}
              </ul>
              <p className="text-xs text-muted-foreground">
                Sold {r.sold_ml}ml · Decanted {r.decanted_ml}ml
              </p>
              <button
                type="button"
                className="btn-ghost justify-self-end"
                onClick={() => setOpen(r.product_id)}
              >
                Manage stock
              </button>
            </li>
          );
        })}
      </ul>
      <Modal
        open={current !== null}
        onClose={() => setOpen(null)}
        title={current?.name ?? ""}
        description="Restock, adjust and review history."
      >
        {current ? <Manage key={current.product_id} row={current} /> : null}
      </Modal>
    </div>
  );
}

function Manage({ row }: { row: InventoryRow }) {
  const qc = useQueryClient();
  const router = useRouter();
  const [f, setF] = useState({
    bottle: "100",
    bottles: "1",
    restockNote: "",
    physical: String(row.physical_ml),
    reason: "",
    reserve: String(row.reserve_ml),
  });
  const [limit, setLimit] = useState(30);
  const history = useQuery({
    queryKey: ["admin", "inventory", row.product_id, limit],
    queryFn: async () => {
      // The table is newer than the generated types.
      const { data, error } = await (supabase as unknown as SupabaseClient)
        .from("inventory_transactions")
        .select("*")
        .eq("product_id", row.product_id)
        .order("id", { ascending: false })
        .limit(limit);
      if (error) throw error;
      return data as {
        id: number;
        type: string;
        delta_ml: number;
        physical_after: number;
        order_id: string | null;
        admin_id: string | null;
        note: string;
        created_at: string;
      }[];
    },
  });
  const run = useMutation({
    mutationFn: (job: () => Promise<unknown>) => job(),
    onSuccess: async () => {
      toast.success("Stock updated");
      await qc.invalidateQueries({ queryKey: ["admin"] });
      await router.invalidate();
    },
    onError: (e: Error) => toast.error(e.message),
  });
  const submit = (job: (() => Promise<unknown>) | null) => (e: FormEvent) => {
    e.preventDefault();
    if (job) run.mutate(job);
    else toast.error("Enter whole numbers");
  };
  const input = (key: keyof typeof f, label: string, numeric = true) => (
    <Labeled label={label}>
      <input
        className="field"
        inputMode={numeric ? "numeric" : "text"}
        maxLength={200}
        value={f[key]}
        onChange={(e) => setF((x) => ({ ...x, [key]: e.target.value }))}
      />
    </Labeled>
  );
  const bottle = whole(f.bottle),
    bottles = whole(f.bottles),
    physical = whole(f.physical),
    reserve = whole(f.reserve);
  const id = row.product_id;

  return (
    <div className="grid gap-6">
      <form
        className="grid items-end gap-3 sm:grid-cols-3"
        onSubmit={submit(
          bottle && bottles ? () => restock(supabase, id, bottle, bottles, f.restockNote) : null,
        )}
      >
        {input("bottle", "Bottle size (ml)")}
        {input("bottles", "Bottles")}
        {input("restockNote", "Note (optional)", false)}
        <button type="submit" className="btn sm:col-span-3" disabled={run.isPending}>
          Add bottles
        </button>
      </form>
      <form
        className="grid items-end gap-3 sm:grid-cols-2"
        onSubmit={submit(
          physical === null ? null : () => adjustStock(supabase, id, physical, f.reason),
        )}
      >
        {input("physical", "Physical stock (ml)")}
        {input("reason", "Reason", false)}
        <button type="submit" className="btn-ghost sm:col-span-2" disabled={run.isPending}>
          Adjust stock
        </button>
      </form>
      <form
        className="grid grid-cols-[1fr_auto] items-end gap-3"
        onSubmit={submit(reserve === null ? null : () => setReserve(supabase, id, reserve))}
      >
        {input("reserve", "Reserve (ml)")}
        <button type="submit" className="btn-ghost" disabled={run.isPending}>
          Save reserve
        </button>
      </form>
      <section>
        <h3 className="font-display text-2xl text-cream">History</h3>
        {history.error ? (
          <p role="alert" className="text-sm text-destructive">
            Could not load history.
          </p>
        ) : null}
        <ul className="mt-2 grid gap-2 text-xs text-muted-foreground">
          {history.data?.map((t) => (
            <li key={t.id} className="border-b border-border pb-2">
              <span className="text-sm text-cream">
                {TYPES[t.type] ?? t.type} {t.delta_ml > 0 ? "+" : ""}
                {t.delta_ml}ml, now {t.physical_after}ml
              </span>
              <br />
              {new Date(t.created_at).toLocaleString()} · {t.note}
              {t.order_id ? (
                <>
                  <br />
                  Order ID {t.order_id}
                </>
              ) : null}
              {t.admin_id ? (
                <>
                  <br />
                  Admin ID {t.admin_id}
                </>
              ) : null}
            </li>
          ))}
        </ul>
        {history.data?.length === limit ? (
          <button type="button" className="btn-ghost mt-3" onClick={() => setLimit((n) => n + 100)}>
            Show older
          </button>
        ) : null}
      </section>
    </div>
  );
}
