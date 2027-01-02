import { useMutation } from "@tanstack/react-query";
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { MessageCircle } from "lucide-react";
import { useState, type FormEvent } from "react";
import { CouponBox, TotalsList } from "@/components/site/BagSummary";
import { EmptyState, PageHeader } from "@/components/site/PageHeader";
import { orderItemText, useSiteOrigin, whatsappLink } from "@/components/site/whatsapp";
import { useCart } from "@/hooks/use-cart";
import { useCartTotals } from "@/hooks/use-cart-totals";
import { useStore } from "@/hooks/use-store";
import { orderSchema } from "@/lib/order-schema";
import { formatTaka, type Area, sizeLabel } from "@/lib/pricing";
import { placeOrder } from "@/lib/storefront.functions";

export const Route = createFileRoute("/checkout")({
  head: () => ({ meta: [{ title: "Checkout | Qayzan Fragrance" }, { name: "description", content: "Place your Cash on Delivery order." }, { name: "robots", content: "noindex" }] }),
  component: CheckoutPage,
});

interface Placed {
  orderNumber: string;
  total: number;
  discount: number;
  deliveryCharge: number;
  summary: string;
}

function CheckoutPage() {
  const { items, coupon, clear, ready } = useCart();
  const { settings } = useStore();
  const router = useRouter();
  const origin = useSiteOrigin();
  const [area, setArea] = useState<Area>("inside");
  const totals = useCartTotals(area);
  const [form, setForm] = useState({ name: "", phone: "", email: "", address: "", note: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [placed, setPlaced] = useState<Placed | null>(null);
  const submitOrder = useServerFn(placeOrder);

  const itemsText = totals.lines.map((l) => orderItemText({ name: l.product.name, slug: l.product.slug, ml: l.size.ml, multiplier: l.size.multiplier, qty: l.qty, unitPrice: l.unitPrice }, origin)).join("\n");

  const mutation = useMutation({
    mutationFn: submitOrder,
    onSuccess: (res) => {
      if (!res.ok) {
        setErrors({ form: res.error });
        void router.invalidate();
        return;
      }
      setPlaced({ orderNumber: res.orderNumber, total: res.total, discount: res.discount, deliveryCharge: res.deliveryCharge, summary: itemsText });
      clear();
      void router.invalidate();
      window.scrollTo({ top: 0 });
    },
    onError: () => setErrors({ form: "We could not place your order. Please check your connection and try again." }),
  });

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const parsed = orderSchema.safeParse({ items, area, name: form.name, phone: form.phone, address: form.address, ...(form.note ? { note: form.note } : {}), ...(form.email.trim() ? { email: form.email.trim() } : {}), ...(coupon && !totals.couponError ? { couponCode: coupon } : {}) });
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "form");
        next[key === "items" ? "form" : key] ??= issue.message;
      }
      setErrors(next);
      return;
    }
    setErrors({});
    mutation.mutate({ data: parsed.data });
  };

  if (placed) {
    const msg = `Hello Qayzan, I placed order ${placed.orderNumber}.\n${placed.summary}\nTotal: ${formatTaka(placed.total)} (Cash on Delivery)`;
    return (
      <>
        <PageHeader eyebrow="Thank you" title="Order placed" />
        <section className="wrap py-[clamp(2rem,4vw,4rem)]">
          <div className="mx-auto max-w-lg border border-border bg-card p-6 text-center" data-testid="order-confirmation">
            <p className="eyebrow">Order number</p>
            <p className="mt-2 font-display text-4xl text-copper">{placed.orderNumber}</p>
            <p className="mt-4 text-sm text-cream/85">
              Pay {formatTaka(placed.total)} in cash when it arrives{placed.deliveryCharge > 0 ? `, including ${formatTaka(placed.deliveryCharge)} delivery` : ", with free delivery"}.
              {placed.discount > 0 ? ` You saved ${formatTaka(placed.discount)}.` : ""}
            </p>
            <div className="mt-6 grid gap-3">
              <a href={whatsappLink(settings.whatsappNumber, msg)} target="_blank" rel="noopener noreferrer" className="btn">
                <MessageCircle className="size-4" /> Confirm on WhatsApp
              </a>
              <Link to="/shop" className="btn-ghost">
                Continue shopping
              </Link>
            </div>
          </div>
        </section>
      </>
    );
  }

  const field = (key: "name" | "phone" | "email" | "address" | "note", label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div>
      <label htmlFor={`co-${key}`} className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
        {label}
      </label>
      <input
        id={`co-${key}`}
        value={form[key]}
        onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
        aria-invalid={Boolean(errors[key])}
        aria-describedby={errors[key] ? `co-${key}-err` : undefined}
        className="field mt-1.5"
        {...props}
      />
      {errors[key] ? (
        <p id={`co-${key}-err`} className="mt-1 text-xs text-destructive">
          {errors[key]}
        </p>
      ) : null}
    </div>
  );

  const waOrder = whatsappLink(settings.whatsappNumber, `Hello Qayzan, I'd like to order:\n${itemsText}\nTotal: ${formatTaka(totals.total)} (Cash on Delivery, ${area === "inside" ? "inside" : "outside"} Dhaka)`);

  return (
    <>
      <PageHeader eyebrow="Cash on Delivery" title="Checkout" />
      <section className="wrap py-[clamp(2rem,4vw,4rem)]">
        {!ready ? (
          <p className="text-center text-sm text-muted-foreground">Loading your bag…</p>
        ) : totals.lines.length === 0 ? (
          <EmptyState title="Your bag is empty">
            <Link to="/shop" className="btn mt-6">
              Shop perfumes
            </Link>
          </EmptyState>
        ) : (
          <form onSubmit={onSubmit} noValidate className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_26rem] lg:gap-14">
            <div className="grid content-start gap-5">
              <h2 className="eyebrow">Delivery details</h2>
              <div className="grid gap-5 md:grid-cols-2">
                {field("name", "Full name", { autoComplete: "name", maxLength: 100 })}
                {field("phone", "Mobile number", { type: "tel", inputMode: "tel", autoComplete: "tel", maxLength: 16, placeholder: "01XXXXXXXXX" })}
              </div>
              {field("email", "Email (optional)", { type: "email", autoComplete: "email", maxLength: 200 })}
              {field("address", "Full address", { autoComplete: "street-address", maxLength: 500 })}
              <fieldset>
                <legend className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Delivery area</legend>
                <div className="mt-1.5 grid gap-2 sm:grid-cols-2">
                  {(["inside", "outside"] as const).map((a) => (
                    <label key={a} className={`flex min-h-14 cursor-pointer items-center justify-between gap-3 border px-4 transition-colors ${area === a ? "border-copper bg-copper/10" : "border-border"}`}>
                      <span className="flex items-center gap-3">
                        <input type="radio" name="area" value={a} checked={area === a} onChange={() => setArea(a)} className="size-4 accent-(--copper)" />
                        <span className="text-sm text-cream">{a === "inside" ? "Inside Dhaka" : "Outside Dhaka"}</span>
                      </span>
                      <span className="price text-sm text-muted-foreground">{formatTaka(a === "inside" ? settings.deliveryInside : settings.deliveryOutside)}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
              {field("note", "Order note (optional)", { maxLength: 500 })}
            </div>

            <aside className="grid content-start gap-5 border border-border bg-card p-5 lg:sticky lg:top-24 lg:self-start">
              <h2 className="eyebrow">Your order</h2>
              <ul className="grid gap-2 text-sm">
                {totals.lines.map((l) => (
                  <li key={l.key} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
                    <span className="min-w-0 truncate text-cream">
                      {l.product.name} <span className="text-muted-foreground">· {sizeLabel(l.size.ml, l.size.multiplier)} · Qty {l.qty}</span>
                    </span>
                    <span className="price text-cream">{formatTaka(l.lineTotal)}</span>
                  </li>
                ))}
              </ul>
              <CouponBox totals={totals} />
              <TotalsList totals={totals} showDelivery />
              {errors["form"] ? (
                <p role="alert" className="text-sm text-destructive">
                  {errors["form"]}
                </p>
              ) : null}
              <button type="submit" disabled={mutation.isPending} className="btn w-full">
                {mutation.isPending ? "Placing order…" : "Place order · Cash on Delivery"}
              </button>
              <a href={waOrder} target="_blank" rel="noopener noreferrer" className="btn-ghost w-full">
                <MessageCircle className="size-4" /> Order on WhatsApp instead
              </a>
              <p className="text-center text-xs text-muted-foreground">Prices and offers are confirmed again when you place the order.</p>
            </aside>
          </form>
        )}
      </section>
    </>
  );
}
