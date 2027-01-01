import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { formatTaka } from "@/lib/pricing";
import type { SectionSlug } from "./sections";

/** The store at a glance. Totals are counted in the database. */
export function OverviewAdmin() {
  const totals = useQuery({
    queryKey: ["admin", "overview"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("admin_overview");
      if (error) throw error;
      const o = (data && typeof data === "object" && !Array.isArray(data) ? data : {}) as Record<string, unknown>;
      return (k: string) => Number(o[k] ?? 0);
    },
  });
  const latest = useQuery({
    queryKey: ["admin", "orders", "latest"],
    queryFn: async () => {
      const { data, error } = await supabase.from("orders").select("id, order_number, customer_name, total, status, created_at").order("created_at", { ascending: false }).order("id").limit(5);
      if (error) throw error;
      return data;
    },
  });

  if (totals.isLoading) return <p className="text-sm text-muted-foreground">Loading the overview…</p>;
  if (totals.error || !totals.data) return <p role="alert" className="text-sm text-destructive">Could not load the overview. Please reload the page.</p>;
  const n = totals.data;
  const cards: { label: string; value: string; note: string; to: SectionSlug }[] = [
    { label: "Orders waiting", value: String(n("pending_orders")), note: `${n("orders")} orders in total`, to: "orders" },
    { label: "Sales", value: formatTaka(n("sales")), note: "All orders except cancelled", to: "orders" },
    { label: "Perfumes", value: String(n("perfumes")), note: `${n("hidden_perfumes")} hidden from the shop`, to: "perfumes" },
    { label: "Low stock", value: String(n("low_stock")), note: `Some sizes unavailable · ${n("out_of_stock")} fully out of stock`, to: "inventory" },
    { label: "Offers running", value: String(n("live_offers")), note: "Live right now", to: "offers" },
    { label: "Pictures", value: String(n("pictures")), note: "In the image library", to: "images" },
    { label: "Newsletter", value: String(n("subscribers")), note: "People on the list", to: "customers" },
  ];

  return (
    <div className="grid gap-8">
      <ul className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {cards.map((c) => (
          <li key={c.label} className="min-w-0">
            <Link to="/admin/$section" params={{ section: c.to }} className="grid h-full content-start gap-1 border border-border bg-card p-4 transition-colors hover:border-copper">
              <span className="text-xs uppercase tracking-[0.16em] text-muted-foreground">{c.label}</span>
              <span className="price truncate text-3xl text-copper">{c.value}</span>
              <span className="text-xs text-muted-foreground">{c.note}</span>
            </Link>
          </li>
        ))}
      </ul>

      <section aria-labelledby="latest-orders">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="latest-orders" className="font-display text-3xl text-cream">
            Latest orders
          </h2>
          <Link to="/admin/$section" params={{ section: "orders" }} className="btn-ghost">
            All orders
          </Link>
        </div>
        {latest.isLoading ? <p className="mt-4 text-sm text-muted-foreground">Loading orders…</p> : null}
        {latest.error ? <p role="alert" className="mt-4 text-sm text-destructive">Could not load the latest orders.</p> : null}
        {latest.data && latest.data.length === 0 ? <p className="mt-4 border border-dashed border-border p-8 text-center text-sm text-muted-foreground">No orders yet.</p> : null}
        {latest.data && latest.data.length > 0 ? (
          <ul className="mt-4 grid gap-2">
            {latest.data.map((o) => (
              <li key={o.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border border-border bg-card p-3">
                <div className="min-w-0">
                  <p className="truncate text-sm text-cream">
                    {o.order_number} · {o.customer_name}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(o.created_at).toLocaleString()} · {o.status}
                  </p>
                </div>
                <p className="price text-lg text-cream">{formatTaka(o.total)}</p>
              </li>
            ))}
          </ul>
        ) : null}
      </section>
    </div>
  );
}

export function ComingNext({ title, text }: { title: string; text: string }) {
  return (
    <div className="max-w-xl border border-dashed border-border p-8">
      <h2 className="font-display text-3xl text-cream">{title}</h2>
      <p className="mt-3 text-sm text-muted-foreground">{text}</p>
    </div>
  );
}
