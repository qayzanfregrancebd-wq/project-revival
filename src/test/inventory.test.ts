import { describe, expect, it } from "vitest";
import { bagMl, computeCart, shortage, type Product } from "@/lib/pricing";

const product: Product = {
  id: "p",
  slug: "p",
  name: "P",
  brand: "Q",
  category: "designer",
  scentFamily: "Woody",
  notes: "",
  description: "",
  imageKey: "bottle-signature",
  imageUrl: null,
  images: [],
  isFeatured: false,
  sellableMl: 13,
  sizes: [3, 6, 10].map((ml) => ({ id: String(ml), ml, price: 100, stock: Math.floor(13 / ml) })),
};
const bag = (...items: [string, number][]) =>
  items.map(([sizeId, qty]) => ({ productId: "p", sizeId, qty }));
const lines = (items: ReturnType<typeof bag>) =>
  computeCart({
    items,
    products: [product],
    offers: [],
    area: "inside",
    settings: { deliveryInside: 0, deliveryOutside: 0, whatsappNumber: "", facebookUrl: "", instagramUrl: "" },
    now: 0,
  }).lines;

describe("shared millilitre stock", () => {
  it("adds up every size of one perfume", () =>
    expect(bagMl(bag(["10", 1], ["6", 2]), product)).toBe(22));
  it("allows a bag that fits exactly", () =>
    expect(shortage(lines(bag(["10", 1], ["3", 1])))).toBeNull());
  it("refuses sizes that fit alone but not together", () =>
    expect(shortage(lines(bag(["10", 1], ["6", 1])))?.neededMl).toBe(16));
});
