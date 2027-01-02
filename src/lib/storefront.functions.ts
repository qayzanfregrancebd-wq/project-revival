import type { WebsiteContent } from "./website-content";
import { createServerFn } from "@tanstack/react-start";
import { computeCart, shortage, sizeLabel, unitMl } from "./pricing";
import { emailSchema, orderSchema } from "./order-schema";
import { loadCatalog, publicClient } from "./storefront.server";

export const getStorefront = createServerFn({ method: "GET" }).handler(async () => {
  const db = publicClient();
  const [catalog, content] = await Promise.all([loadCatalog(db), db.rpc("published_website_content")]);
  if (content.error) throw new Error("Website content could not be loaded.");
  const websiteContent = (content.data ?? {}) as WebsiteContent;
  return { ...catalog, websiteContent, serverNow: Date.now() };
});

type OrderResult =
  | { ok: true; orderNumber: string; total: number; subtotal: number; discount: number; deliveryCharge: number }
  | { ok: false; error: string };

/** Places a Cash on Delivery order. Prices, offers and delivery are recalculated here from the database. */
export const placeOrder = createServerFn({ method: "POST" })
  .inputValidator((d) => orderSchema.parse(d))
  .handler(async ({ data }): Promise<OrderResult> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const catalog = await loadCatalog(supabaseAdmin);
    const totals = computeCart({
      items: data.items,
      products: catalog.products,
      offers: catalog.offers,
      couponCode: data.couponCode ?? null,
      area: data.area,
      settings: catalog.settings,
      now: Date.now(),
    });
    if (totals.missing.length > 0 || totals.lines.length === 0)
      return { ok: false, error: "Some items in your bag are no longer available. Please review your bag." };
    const short = shortage(totals.lines);
    if (short)
      return {
        ok: false,
        error: `Not enough ${short.product.name} left: your bag needs ${short.neededMl}ml and ${short.product.sellableMl}ml is available.`,
      };

    const orderNumber = `QZ-${Date.now().toString(36).toUpperCase()}${Math.floor(Math.random() * 900 + 100)}`;
    const order = {
      order_number: orderNumber,
      customer_name: data.name,
      phone: data.phone,
      address: data.address,
      area: data.area,
      note: data.note ?? "",
      items: totals.lines.map((l) => ({
        product_id: l.product.id,
        name: l.product.name,
        size: `${sizeLabel(l.size.ml, l.size.multiplier)} decant`,
        // Total millilitres per item: what the database holds and deducts.
        size_ml: unitMl(l.size),
        qty: l.qty,
        original_price: l.originalPrice,
        unit_price: l.unitPrice,
        offer: l.offerTitle,
      })),
      subtotal: totals.originalSubtotal,
      discount: totals.discountTotal,
      delivery_charge: totals.deliveryCharge,
      total: totals.total,
      coupon_code: totals.couponApplied ? (data.couponCode ?? null) : null,
    };
    const withEmail = data.email ? { ...order, email: data.email.toLowerCase() } : order;
    let { error } = await supabaseAdmin.from("orders").insert(withEmail as typeof order);
    // Until the customer database script has run there is no email column: keep taking orders.
    if (error && data.email && error.code === "PGRST204") ({ error } = await supabaseAdmin.from("orders").insert(order));
    if (error) {
      console.error(error);
      // The database refuses the order if another customer took the stock a moment earlier.
      if (error.message.startsWith("Not enough stock")) return { ok: false, error: error.message };
      return { ok: false, error: "We could not place your order. Please try again." };
    }
    return {
      ok: true,
      orderNumber,
      total: totals.total,
      subtotal: totals.originalSubtotal,
      discount: totals.discountTotal,
      deliveryCharge: totals.deliveryCharge,
    };
  });

export const subscribeNewsletter = createServerFn({ method: "POST" })
  .inputValidator((d) => emailSchema.parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("newsletter_subscribers")
      .upsert({ email: data.email.toLowerCase() }, { onConflict: "email", ignoreDuplicates: true });
    if (error) {
      console.error(error);
      return { ok: false as const };
    }
    return { ok: true as const };
  });
