import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { formatTaka } from "@/lib/pricing";
import { parseSocialUrl, SOCIAL_URL_MAX } from "@/lib/social";
import { Labeled, num, Pick } from "./ui";

const STATUSES = ["pending", "confirmed", "shipped", "delivered", "cancelled"].map((s) => ({ value: s, label: s[0]?.toUpperCase() + s.slice(1) }));

interface OrderItem {
  name?: string;
  size?: string;
  qty?: number;
  unit_price?: number;
}

export function OrdersAdmin() {
  const qc = useQueryClient();
  const orders = useQuery({
    queryKey: ["admin", "orders"],
    queryFn: async () => {
      const { data, error } = await supabase.from("orders").select("*").order("created_at", { ascending: false }).order("id").limit(100);
      if (error) throw error;
      return data;
    },
  });
  const setStatus = useMutation({
    mutationFn: async (v: { id: string; status: string }) => {
      const { error } = await supabase.from("orders").update({ status: v.status }).eq("id", v.id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin"] }),
    onError: (e: Error) => toast.error(e.message),
  });

  if (orders.isLoading) return <p className="text-sm text-muted-foreground">Loading orders…</p>;
  if (orders.error) return <p className="text-sm text-destructive">Could not load orders.</p>;
  if (!orders.data || orders.data.length === 0) return <p className="border border-dashed border-border p-8 text-center text-sm text-muted-foreground">No orders yet.</p>;

  return (
    <div>
      <p className="text-sm text-muted-foreground">Showing the latest {orders.data.length} orders.</p>
      <ul className="mt-4 grid gap-3 md:grid-cols-2">
        {orders.data.map((o) => {
          const items = Array.isArray(o.items) ? (o.items as OrderItem[]) : [];
          return (
            <li key={o.id} className="grid min-w-0 content-start gap-3 border border-border bg-card p-4">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
                <div className="min-w-0">
                  <h3 className="font-display text-2xl text-copper">{o.order_number}</h3>
                  <p className="text-xs text-muted-foreground">{new Date(o.created_at).toLocaleString()}</p>
                </div>
                <p className="price text-xl text-cream">{formatTaka(o.total)}</p>
              </div>
              <p className="break-words text-sm text-cream">
                {o.customer_name} · <a href={`tel:${o.phone}`} className="underline">{o.phone}</a>
                <br />
                <span className="text-muted-foreground">
                  {o.address} ({o.area === "inside" ? "Inside Dhaka" : "Outside Dhaka"})
                </span>
              </p>
              <ul className="text-sm text-cream/85">
                {items.map((it, i) => (
                  <li key={i}>
                    {it.name} · {it.size} · Qty {it.qty} · {formatTaka((it.unit_price ?? 0) * (it.qty ?? 0))}
                  </li>
                ))}
              </ul>
              <p className="text-xs text-muted-foreground">
                Discount {formatTaka(o.discount)} · Delivery {formatTaka(o.delivery_charge)}
                {o.coupon_code ? ` · Code ${o.coupon_code}` : ""}
                {o.note ? ` · Note: ${o.note}` : ""}
              </p>
              <Labeled label="Status">
                <Pick label={`Status of ${o.order_number}`} value={o.status} onChange={(status) => setStatus.mutate({ id: o.id, status })} options={STATUSES} />
              </Labeled>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function SettingsAdmin() {
  const qc = useQueryClient();
  const router = useRouter();
  const settings = useQuery({
    queryKey: ["admin", "settings"],
    queryFn: async () => {
      const { data, error } = await supabase.from("store_settings").select("*").eq("id", 1).single();
      if (error) throw error;
      return data;
    },
  });
  const [form, setForm] = useState({ inside: "", outside: "", whatsapp: "", facebook: "", instagram: "" });
  useEffect(() => {
    if (settings.data) setForm({ inside: String(settings.data.delivery_inside_dhaka), outside: String(settings.data.delivery_outside_dhaka), whatsapp: settings.data.whatsapp_number, facebook: settings.data.facebook_url ?? "", instagram: settings.data.instagram_url ?? "" });
  }, [settings.data]);

  // The link columns arrive with drizzle/migrations/0008_social_links.sql. Until then, the other settings must still save.
  const socialReady = !!settings.data && "facebook_url" in settings.data && "instagram_url" in settings.data;
  const facebook = parseSocialUrl("facebook", form.facebook);
  const instagram = parseSocialUrl("instagram", form.instagram);
  const [showErrors, setShowErrors] = useState(false);

  const save = useMutation({
    mutationFn: async () => {
      const links = socialReady && facebook.ok && instagram.ok ? { facebook_url: facebook.url, instagram_url: instagram.url } : {};
      // select().single() turns an update that the database rules silently skipped into an error.
      const { error } = await supabase
        .from("store_settings")
        .update({ delivery_inside_dhaka: num(form.inside), delivery_outside_dhaka: num(form.outside), whatsapp_number: form.whatsapp.replace(/[^\d+]/g, "").slice(0, 20), ...links })
        .eq("id", 1)
        .select("id")
        .single();
      if (error) throw error;
    },
    onSuccess: async () => {
      toast.success("Settings saved");
      await qc.invalidateQueries({ queryKey: ["admin", "settings"] });
      await router.invalidate();
    },
    onError: (e: Error) => toast.error(e.message),
  });
  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (socialReady && (!facebook.ok || !instagram.ok)) {
      setShowErrors(true);
      toast.error("Check the social media links. Nothing was saved.");
      return;
    }
    save.mutate();
  };

  const socialFields = [
    { key: "facebook", label: "Facebook Page URL", placeholder: "https://www.facebook.com/myfragrancepage", result: facebook },
    { key: "instagram", label: "Instagram Page URL", placeholder: "https://www.instagram.com/myfragrancepage/", result: instagram },
  ] as const;

  if (settings.isLoading) return <p className="text-sm text-muted-foreground">Loading settings…</p>;
  return (
    <form onSubmit={onSubmit} className="grid max-w-2xl gap-4 md:grid-cols-2">
      <Labeled label="Delivery inside Dhaka (৳)">
        <input className="field" inputMode="numeric" value={form.inside} onChange={(e) => setForm((f) => ({ ...f, inside: e.target.value }))} />
      </Labeled>
      <Labeled label="Delivery outside Dhaka (৳)">
        <input className="field" inputMode="numeric" value={form.outside} onChange={(e) => setForm((f) => ({ ...f, outside: e.target.value }))} />
      </Labeled>
      <div className="md:col-span-2">
        <Labeled label="WhatsApp number" hint="With country code, for example 8801712345678. Used by every WhatsApp button.">
          <input className="field" type="tel" inputMode="tel" maxLength={20} value={form.whatsapp} onChange={(e) => setForm((f) => ({ ...f, whatsapp: e.target.value }))} />
        </Labeled>
      </div>
      {socialFields.map((s) => (
        <div key={s.key} className="md:col-span-2">
          <Labeled label={s.label} hint="Leave empty to hide the icon on the website.">
            <input
              className="field disabled:opacity-50"
              type="text"
              inputMode="url"
              autoCapitalize="none"
              spellCheck={false}
              maxLength={SOCIAL_URL_MAX}
              placeholder={s.placeholder}
              disabled={!socialReady}
              aria-invalid={showErrors && !s.result.ok}
              value={form[s.key]}
              onChange={(e) => setForm((f) => ({ ...f, [s.key]: e.target.value }))}
            />
          </Labeled>
          {showErrors && !s.result.ok ? (
            <p role="alert" className="mt-1.5 break-words text-xs text-destructive">
              {s.result.error}
            </p>
          ) : null}
        </div>
      ))}
      {settings.data && !socialReady ? (
        <p className="text-sm text-muted-foreground md:col-span-2">Social links need a one-time database update before they can be saved. Your other settings save as usual.</p>
      ) : null}
      <button type="submit" className="btn justify-self-start" disabled={save.isPending || !settings.data}>
        {save.isPending ? "Saving…" : "Save settings"}
      </button>
    </form>
  );
}
