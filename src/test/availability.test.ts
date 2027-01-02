import { describe, expect, it } from "vitest";

// The shop derives a size's count as floor(sellable / ml); zero means "Out of stock".
const available = (sellable: number) => [3, 6, 10, 15, 30].filter((ml) => Math.floor(sellable / ml) > 0);

describe("size availability from sellable ml", () => {
  it("29ml", () => expect(available(29)).toEqual([3, 6, 10, 15]));
  it("12ml", () => expect(available(12)).toEqual([3, 6, 10]));
  it("5ml", () => expect(available(5)).toEqual([3]));
  it("restocked", () => expect(available(105)).toEqual([3, 6, 10, 15, 30]));
});
