import { describe, expect, it } from "vitest";
import { bestAutoOffer, computeCart, type Offer, type Product, type Settings } from "@/lib/pricing";

const NOW = Date.parse("2026-12-28T00:00:00Z");
const settings: Settings = { deliveryInside: 70, deliveryOutside: 130, whatsappNumber: "", facebookUrl: "", instagramUrl: "" };
const product = (id: string): Product => ({
  id, slug: id, name: id, brand: "Q", category: "designer", scentFamily: "Woody", notes: "", description: "",
  imageKey: "bottle-signature", imageUrl: null, images: [], isFeatured: false, sellableMl: 93,
  sizes: [{ id: `${id}-3`, ml: 3, price: 250, stock: 5 }, { id: `${id}-10`, ml: 10, price: 1050, stock: 5 }],
});
const ten = (p: Product) => p.sizes[1]!;
const offer = (o: Partial<Offer>): Offer => ({
  id: "o", title: "o", description: "", offerType: "discount", discountType: "percentage", discountValue: 0,
  couponCode: null, minOrderAmount: 0, startsAt: "2026-12-01T00:00:00Z", endsAt: "2027-01-10T00:00:00Z",
  isActive: true, isSample: true, productIds: [], ...o,
});
const a = product("a");
const b = product("b");
const cart = (items: { productId: string; qty: number; sizeId?: string }[], offers: Offer[], extra: { couponCode?: string; area?: "inside" | "outside" } = {}) =>
  computeCart({ items: items.map((i) => ({ productId: i.productId, qty: i.qty, sizeId: i.sizeId ?? `${i.productId}-10` })), products: [a, b], offers, settings, now: NOW, area: extra.area ?? "inside", couponCode: extra.couponCode ?? null });

describe("offer pricing", () => {
  it("takes a percentage off a product", () => {
    expect(bestAutoOffer(a, [offer({ discountValue: 15, productIds: ["a"] })], NOW, ten(a))?.price).toBe(893);
  });
  it("takes a fixed amount off a product", () => {
    expect(bestAutoOffer(a, [offer({ discountType: "fixed", discountValue: 200, productIds: ["a"] })], NOW, ten(a))?.price).toBe(850);
  });
  it("ignores expired, not yet started and switched-off offers", () => {
    const base = { discountValue: 15, productIds: ["a"] };
    expect(bestAutoOffer(a, [offer({ ...base, endsAt: "2026-12-27T00:00:00Z" })], NOW, ten(a))).toBeNull();
    expect(bestAutoOffer(a, [offer({ ...base, startsAt: "2026-12-29T00:00:00Z" })], NOW, ten(a))).toBeNull();
    expect(bestAutoOffer(a, [offer({ ...base, isActive: false })], NOW, ten(a))).toBeNull();
  });
  it("applies a coupon only when its code is entered", () => {
    const offers = [offer({ discountValue: 10, couponCode: "SAVE10" })];
    expect(cart([{ productId: "a", qty: 1 }], offers).subtotal).toBe(1050);
    const withCode = cart([{ productId: "a", qty: 1 }], offers, { couponCode: "save10" });
    expect(withCode.subtotal).toBe(945);
    expect(withCode.couponApplied).toBe(true);
    expect(cart([{ productId: "a", qty: 1 }], offers, { couponCode: "WRONG" }).couponError).not.toBeNull();
  });
  it("gives a product only its best discount, never two", () => {
    const offers = [offer({ id: "1", discountValue: 15, productIds: ["a"] }), offer({ id: "2", discountValue: 10, couponCode: "SAVE10" })];
    expect(cart([{ productId: "a", qty: 2 }], offers, { couponCode: "SAVE10" }).subtotal).toBe(1786);
  });
  it("applies a combo only when every product of the set is in the bag", () => {
    const offers = [offer({ offerType: "combo", discountType: "fixed", discountValue: 200, productIds: ["a", "b"] })];
    expect(cart([{ productId: "a", qty: 1 }], offers).comboDiscount).toBe(0);
    const both = cart([{ productId: "a", qty: 1 }, { productId: "b", qty: 1 }], offers);
    expect(both.comboDiscount).toBe(200);
    expect(both.total).toBe(2100 - 200 + 70);
  });
  it("charges delivery by area and waives it for a free delivery offer", () => {
    expect(cart([{ productId: "a", qty: 1 }], []).deliveryCharge).toBe(70);
    expect(cart([{ productId: "a", qty: 1 }], [], { area: "outside" }).deliveryCharge).toBe(130);
    const free = [offer({ offerType: "free_delivery", minOrderAmount: 3000 })];
    expect(cart([{ productId: "a", qty: 2 }], free, { area: "outside" }).deliveryCharge).toBe(130);
    expect(cart([{ productId: "a", qty: 3 }], free, { area: "outside" }).deliveryCharge).toBe(0);
  });
  it("prices each decant size on its own", () => {
    const offers = [offer({ offerType: "decant", discountValue: 10 })];
    const t = cart([{ productId: "a", qty: 1, sizeId: "a-3" }, { productId: "a", qty: 2, sizeId: "a-10" }], offers);
    expect(t.lines.map((l) => l.unitPrice)).toEqual([225, 945]);
    expect(t.subtotal).toBe(225 + 1890);
  });
  it("sells decants only: an item without a decant size is never sold", () => {
    const t = cart([{ productId: "a", qty: 1, sizeId: "" }, { productId: "a", qty: 1, sizeId: "bottle" }], []);
    expect(t.lines).toEqual([]);
    expect(t.missing).toEqual(["a:", "a:bottle"]);
    expect(t.total).toBe(0);
  });
  it("ignores products that are not in the catalogue and caps quantity", () => {
    const t = cart([{ productId: "zzz", qty: 1 }, { productId: "a", qty: 999 }], []);
    expect(t.missing).toEqual(["zzz:zzz-10"]);
    expect(t.lines[0]?.qty).toBe(20);
  });
});
