import type { SupabaseClient } from "@supabase/supabase-js";
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { customerStatus, downloadCsv, type Customer, type CustomerPage } from "@/lib/customers";
import { formatTaka } from "@/lib/pricing";
import { DeleteButton, Labeled, Modal, Pick } from "./ui";

// The generated database types do not list the customer table and function yet.
const db = () => supabase as unknown as SupabaseClient;
const PAGE = 20;
const day = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "—");
const news = (yes: boolean) => (yes ? "Newsletter Subscriber" : "Not Subscribed");

async function load(search: string, filter: string, sort: string, limit: number, offset: number): Promise<CustomerPage> {
  const { data, error } = await db().rpc("admin_customers", { _search: search, _filter: filter, _sort: sort, _limit: limit, _offset: offset });
  if (error) throw new Error(error.message);
  return data as CustomerPage;
}

export function CustomersAdmin() {
  const [view, setView] = useState<"customers" | "subscribers">("customers");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(0);
  const [openId, setOpenId] = useState<string | null>(null);
  const [open, setOpen] = useState<Customer | null>(null);

  const list = useQuery({
    queryKey: ["admin", "customers", search, filter, sort, page],
    queryFn: () => load(search, filter, sort, PAGE, page * PAGE),
    placeholderData: keepPreviousData,
    refetchInterval: 30_000, // new orders show up on their own
  });

  const exportAll = async () => {
    try {
      const rows: Customer[] = [];
      for (;;) {
        const part = await load(search, filter, sort, 1000, rows.length);
        rows.push(...part.rows);
        if (!part.rows.length || rows.length >= part.matching) break;
      }
      downloadCsv("qayzan-customers.csv", [
        ["Name", "Phone", "Email", "Address", "Total orders", "Total spent (BDT)", "First order", "Last order", "Status", "Newsletter"],
        ...rows.map((c) => [c.name, c.phone, c.email ?? "", c.address, c.orders, c.spent, day(c.first_order), day(c.last_order), customerStatus(c.orders), news(c.subscribed)]),
      ]);
    } catch {
      toast.error("The export failed. Please try again.");
    }
  };

  if (list.error) return <p role="alert" className="text-sm text-destructive">Customers could not be loaded. Make sure database/customers.sql has been run in Supabase.</p>;
  if (!list.data) return <p className="text-sm text-muted-foreground">Loading customers…</p>;
  const { summary, rows, matching } = list.data;
  const pages = Math.max(1, Math.ceil(matching / PAGE));
  const show = (c: Customer) => { setOpen(c); setOpenId(c.id); };

  return (
    <div className="grid min-w-0 gap-6">
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[["Total Customers", summary.total], ["New Customers", summary.new], ["Returning Customers", summary.returning], ["Total Customer Revenue", formatTaka(summary.revenue)]].map(([label, value]) => (
          <div key={label} className="border border-border bg-card p-4">
            <dt className="eyebrow">{label}</dt>
            <dd className="mt-2 break-words font-display text-3xl text-cream">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="flex gap-2">
        {(["customers", "subscribers"] as const).map((v) => (
          <button key={v} type="button" aria-pressed={view === v} className={`btn-ghost min-h-11 px-4 capitalize ${view === v ? "border-copper text-copper" : ""}`} onClick={() => setView(v)}>
            {v === "customers" ? "Customers" : "Newsletter list"}
          </button>
        ))}
      </div>

      {view === "subscribers" ? <Subscribers /> : (
        <>
          <div className="grid items-end gap-3 md:grid-cols-[minmax(0,1fr)_12rem_12rem_auto]">
            <Labeled label="Search">
              <input type="search" className="field" placeholder="Name, phone or email" value={search} onChange={(e) => { setSearch(e.target.value); setPage(0); }} />
            </Labeled>
            <Labeled label="Show">
              <Pick label="Show" value={filter} onChange={(v) => { setFilter(v); setPage(0); }} options={[{ value: "all", label: "All customers" }, { value: "new", label: "New" }, { value: "returning", label: "Returning" }]} />
            </Labeled>
            <Labeled label="Sort">
              <Pick label="Sort" value={sort} onChange={(v) => { setSort(v); setPage(0); }} options={[{ value: "newest", label: "Newest" }, { value: "oldest", label: "Oldest" }, { value: "spending", label: "Highest spending" }]} />
            </Labeled>
            <button type="button" className="btn-ghost min-h-11" onClick={() => void exportAll()} disabled={!matching}>Export CSV</button>
          </div>

          {!rows.length ? <p className="border border-dashed border-border p-8 text-center text-sm text-muted-foreground">No customers found.</p> : (
            <div className="min-w-0 overflow-x-auto border border-border">
              <table className="w-full text-left text-sm">
                <thead className="hidden text-xs uppercase tracking-[0.14em] text-copper md:table-header-group">
                  <tr>{["Customer Name", "Phone Number", "Email", "Total Orders", "Total Spent (৳)", "Last Order", "Customer Status", "Actions"].map((h) => <th key={h} className="p-3 font-medium">{h}</th>)}</tr>
                </thead>
                <tbody>
                  {rows.map((c) => (
                    <tr key={c.id} className="block cursor-pointer border-t border-border bg-card p-3 hover:bg-copper/5 md:table-row md:p-0" onClick={() => show(c)}>
                      {([["Name", c.name], ["Phone", c.phone], ["Email", c.email ?? "—"], ["Orders", c.orders], ["Spent", formatTaka(c.spent)], ["Last order", day(c.last_order)], ["Status", customerStatus(c.orders)]] as const).map(([label, value]) => (
                        <td key={label} className="flex justify-between gap-4 py-1 text-cream md:table-cell md:p-3">
                          <span className="text-muted-foreground md:hidden">{label}</span>
                          <span className="min-w-0 break-all md:break-normal">{value}</span>
                        </td>
                      ))}
                      <td className="block pt-2 md:table-cell md:p-3">
                        <button type="button" aria-label={`View ${c.name}`} className="btn-ghost min-h-11 w-full px-3 text-[0.7rem] md:w-auto">View</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="flex items-center justify-between gap-3 text-sm text-muted-foreground">
            <button type="button" className="btn-ghost min-h-11" disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</button>
            <span>Page {page + 1} of {pages} · {matching} found</span>
            <button type="button" className="btn-ghost min-h-11" disabled={page + 1 >= pages} onClick={() => setPage(page + 1)}>Next</button>
          </div>
        </>
      )}
      {open && openId ? <Profile key={openId} customer={rows.find((r) => r.id === openId) ?? open} onClose={() => setOpenId(null)} /> : null}
    </div>
  );
}

interface Item { name?: string; size?: string; qty?: number; unit_price?: number }

function Profile({ customer: c, onClose }: { customer: Customer; onClose: () => void }) {
  const qc = useQueryClient();
  const [form, setForm] = useState({ name: c.name, phone: c.phone, email: c.email ?? "", address: c.address });
  const [busy, setBusy] = useState(false);
  const orders = useQuery({
    queryKey: ["admin", "customer-orders", c.id],
    queryFn: async () => {
      const { data, error } = await db().from("orders").select("*").eq("customer_id", c.id).order("created_at", { ascending: false });
      if (error) throw error;
      return data as { id: string; order_number: string; created_at: string; total: number; status: string; items: Item[] }[];
    },
  });

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const { data, error } = await db().from("customers").update(form).eq("id", c.id).select("id");
    setBusy(false);
    if (error || !data?.length) return void toast.error(error?.code === "23505" ? "Another customer already has this phone number." : "Could not save the customer.");
    toast.success("Customer saved");
    await qc.invalidateQueries({ queryKey: ["admin", "customers"] });
  };
  const remove = async () => {
    const { data, error } = await db().from("customers").delete().eq("id", c.id).select("id");
    if (error || !data?.length) return void toast.error("Could not delete the customer.");
    toast.success("Profile deleted. The orders are kept.");
    onClose();
    await qc.invalidateQueries({ queryKey: ["admin", "customers"] });
  };
  const field = (key: keyof typeof form, label: string, type = "text", required = true) => (
    <Labeled label={label}>
      <input className="field" type={type} required={required} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
    </Labeled>
  );

  return (
    <Modal open onClose={onClose} title={c.name} description={`${customerStatus(c.orders)} customer · ${news(c.subscribed)}`}>
      <p className="text-sm text-cream">{c.orders} orders · {formatTaka(c.spent)} spent · first {day(c.first_order)} · last {day(c.last_order)}</p>
      <form onSubmit={(e) => void save(e)} className="grid gap-3 sm:grid-cols-2">
        {field("name", "Full name")}
        {field("phone", "Phone number", "tel")}
        {field("email", "Email", "email", false)}
        {field("address", "Delivery address", "text", false)}
        <button type="submit" className="btn sm:col-span-2" disabled={busy}>{busy ? "Saving…" : "Save changes"}</button>
      </form>
      <h3 className="eyebrow">Purchase history</h3>
      {orders.error ? <p className="text-sm text-destructive">Orders could not be loaded.</p> : !orders.data ? <p className="text-sm text-muted-foreground">Loading…</p> : (
        <ul className="grid gap-3">
          {orders.data.map((o) => (
            <li key={o.id} className="border border-border p-3 text-sm">
              <p className="flex justify-between gap-3"><span className="font-display text-xl text-copper">{o.order_number}</span><span className="text-cream">{formatTaka(o.total)}</span></p>
              <p className="text-xs capitalize text-muted-foreground">{day(o.created_at)} · {o.status}</p>
              <ul className="mt-1 text-cream/85">
                {(Array.isArray(o.items) ? o.items : []).map((it, i) => <li key={i}>{it.name} · {it.size} · Qty {it.qty} · {formatTaka((it.unit_price ?? 0) * (it.qty ?? 0))}</li>)}
              </ul>
            </li>
          ))}
        </ul>
      )}
      <div><DeleteButton label={`customer ${c.name}`} onConfirm={() => void remove()} /></div>
    </Modal>
  );
}

function Subscribers() {
  const [page, setPage] = useState(0);
  const subs = useQuery({
    queryKey: ["admin", "subscribers", page],
    queryFn: async () => {
      const { data, error, count } = await db().from("newsletter_subscribers").select("email, created_at", { count: "exact" }).order("created_at", { ascending: false }).range(page * PAGE, page * PAGE + PAGE - 1);
      if (error) throw error;
      const known = await db().from("customers").select("email").in("email", data.map((s) => s.email));
      if (known.error) throw known.error;
      const set = new Set(known.data.map((k) => k.email));
      return { rows: data.map((s) => ({ ...s, customer: set.has(s.email) })), count: count ?? 0 };
    },
  });
  const exportAll = async () => {
    const all: { email: string; created_at: string }[] = [];
    for (;;) {
      const { data, error } = await db().from("newsletter_subscribers").select("email, created_at").order("created_at").order("id").range(all.length, all.length + 999);
      if (error) return void toast.error("The export failed.");
      if (!data.length) break;
      all.push(...data);
    }
    downloadCsv("qayzan-newsletter.csv", [["Email", "Subscribed on"], ...all.map((s) => [s.email, day(s.created_at)])]);
  };
  if (subs.error) return <p className="text-sm text-destructive">Subscribers could not be loaded.</p>;
  if (!subs.data) return <p className="text-sm text-muted-foreground">Loading…</p>;
  return (
    <div className="grid gap-3">
      <div><button type="button" className="btn-ghost min-h-11" onClick={() => void exportAll()} disabled={!subs.data.count}>Export CSV</button></div>
      <ul className="border border-border">
        {subs.data.rows.map((s) => (
          <li key={s.email} className="flex flex-wrap justify-between gap-2 border-b border-border bg-card p-3 text-sm">
            <span className="break-all text-cream">{s.email}</span>
            <span className="text-muted-foreground">{day(s.created_at)} · {s.customer ? "Customer" : "No order yet"}</span>
          </li>
        ))}
        {!subs.data.count ? <li className="p-6 text-center text-sm text-muted-foreground">No subscribers yet.</li> : null}
      </ul>
      <div className="flex items-center justify-between">
        <button type="button" className="btn-ghost min-h-11" disabled={!page} onClick={() => setPage(page - 1)}>Previous</button>
        <button type="button" className="btn-ghost min-h-11" disabled={(page + 1) * PAGE >= subs.data.count} onClick={() => setPage(page + 1)}>Next</button>
      </div>
    </div>
  );
}
