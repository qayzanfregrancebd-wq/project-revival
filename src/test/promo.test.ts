import { describe, expect, it } from "vitest";
import { promoAllowed, promoDue, type Promo } from "@/lib/promo";

const p: Promo = { enabled: true, image_path: "popups/a.jpg", frequency: "session", delay_seconds: 0, starts_at: null, ends_at: null, pages: "all", device: "both", include_checkout: false };
const at = Date.parse("2027-01-10T00:00:00Z");

describe("promo popup rules", () => {
  it("respects switch, dates, device and pages", () => {
    expect(promoAllowed(p, "/shop", false, at)).toBe(true);
    expect(promoAllowed({ ...p, enabled: false }, "/", false, at)).toBe(false);
    expect(promoAllowed({ ...p, starts_at: "2027-02-01T00:00:00Z" }, "/", false, at)).toBe(false);
    expect(promoAllowed({ ...p, ends_at: "2027-01-01T00:00:00Z" }, "/", false, at)).toBe(false);
    expect(promoAllowed({ ...p, device: "mobile" }, "/", false, at)).toBe(false);
    expect(promoAllowed({ ...p, pages: "home" }, "/shop", false, at)).toBe(false);
  });
  it("stays off admin, and off checkout and sign-in unless enabled", () => {
    expect(promoAllowed({ ...p, include_checkout: true }, "/admin/popup", false, at)).toBe(false);
    for (const path of ["/cart", "/checkout", "/auth"]) {
      expect(promoAllowed(p, path, false, at)).toBe(false);
      expect(promoAllowed({ ...p, include_checkout: true }, path, false, at)).toBe(true);
    }
  });
  it("respects frequency", () => {
    expect(promoDue("session", at, at)).toBe(false);
    expect(promoDue("once", at, at + 1e10)).toBe(false);
    expect(promoDue("daily", at, at + 86_400_000)).toBe(true);
    expect(promoDue("every_visit", at, at)).toBe(true);
  });
});
