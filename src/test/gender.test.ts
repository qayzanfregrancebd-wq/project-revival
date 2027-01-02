import { describe, expect, it } from "vitest";
import { genderOf, matchesGender } from "@/lib/gender";

describe("gender filter", () => {
  const all = ["male", "female", "unisex", null] as const;
  const shown = (f: "male" | "female" | "unisex" | undefined) => all.filter((g) => matchesGender(g, f));
  it("follows the store's rules", () => {
    expect(shown("male")).toEqual(["male", "unisex"]);
    expect(shown("female")).toEqual(["female", "unisex"]);
    expect(shown("unisex")).toEqual(["unisex"]);
    expect(shown(undefined)).toHaveLength(4);
  });
  it("never guesses", () => {
    expect(genderOf(undefined)).toBeNull();
    expect(genderOf("men")).toBeNull();
  });
});
