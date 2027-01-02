import { describe, expect, it } from "vitest";
import { bagMl, sizeLabel, unitMl, type Product } from "@/lib/pricing";

const product = { id: "p", sizes: [{ id: "one", ml: 6, price: 400, stock: 9 }, { id: "three", ml: 6, multiplier: 3, price: 1050, stock: 3 }] } as unknown as Product;

describe("size multiplier", () => {
  it("hides x1", () => expect([sizeLabel(6), sizeLabel(6, 1), sizeLabel(6, 3)]).toEqual(["6 ml", "6 ml", "6 ml × 3"]));
  it("does not change what comes out of stock", () => expect(unitMl({ ml: 6, multiplier: 3 })).toBe(6));
  it("totals a mixed bag", () => expect(bagMl([{ productId: "p", sizeId: "one", qty: 1 }, { productId: "p", sizeId: "three", qty: 2 }], product)).toBe(18));
});
