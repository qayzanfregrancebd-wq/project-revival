import { describe, expect, it } from "vitest";
import { discountedPrice, type ProductDiscount } from "@/lib/discounts";
import { computeCart, type Product, type Settings } from "@/lib/pricing";

const d = (percent: number, extra: Partial<ProductDiscount> = {}): ProductDiscount => ({
  product_id: "p",
  enabled: true,
  percent,
  manual_prices: {},
  ...extra,
});
const settings: Settings = {
  deliveryInside: 70,
  deliveryOutside: 130,
  whatsappNumber: "",
  facebookUrl: "",
  instagramUrl: "",
};

describe("perfume discounts", () => {
  it("calculates, rounds, overrides and switches off", () => {
    expect(discountedPrice(d(10), "s", 250)).toBe(225);
    expect(discountedPrice(d(15), "s", 250)).toBe(213);
    expect(discountedPrice(d(10, { manual_prices: { s: 199 } }), "s", 250)).toBe(199);
    expect(discountedPrice(d(10, { enabled: false }), "s", 250)).toBeUndefined();
    expect(discountedPrice(undefined, "s", 250)).toBeUndefined();
  });
  it("charges the discounted price in the bag", () => {
    const product = {
      id: "p",
      name: "P",
      sellableMl: 100,
      sizes: [{ id: "s", ml: 3, price: 250, stock: 10, salePrice: 213 }],
    } as unknown as Product;
    const cart = computeCart({
      items: [{ productId: "p", sizeId: "s", qty: 2 }],
      products: [product],
      offers: [],
      area: "inside",
      settings,
      now: Date.now(),
    });
    expect(cart.subtotal).toBe(426);
    expect(cart.discountTotal).toBe(74);
    expect(cart.total).toBe(496);
  });
});
