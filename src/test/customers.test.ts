import { describe, expect, it } from "vitest";
import { customerStatus, toCsv } from "@/lib/customers";

describe("customers", () => {
  it("labels new and returning", () => {
    expect(customerStatus(1)).toBe("New");
    expect(customerStatus(2)).toBe("Returning");
  });
  it("writes safe CSV", () => {
    expect(toCsv([['A "B", C', "=1+1", 5]])).toBe('"A ""B"", C","\'=1+1","5"');
  });
});
