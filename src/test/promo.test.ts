import { describe, expect, it } from "vitest";
import { deviceOf, promoAllowed, promoDue, type Promo } from "@/lib/promo";

const p: Promo = { enabled: true, image_path: "popups/a.jpg", frequency: "session", delay_seconds: 0, starts_at: null, ends_at: null, pages: "all", show_desktop: true, show_tablet: true, show_mobile: true, include_checkout: false };
const at = Date.parse("2027-01-10T00:00:00Z");

describe("promo popup rules", () => {
  it("respects switch, dates, device and pages", () => {
    expect(promoAllowed(p, "/shop", "desktop", at)).toBe(true);
    expect(promoAllowed({ ...p, enabled: false }, "/", "desktop", at)).toBe(false);
    expect(promoAllowed({ ...p, starts_at: "2027-02-01T00:00:00Z" }, "/", "desktop", at)).toBe(false);
    expect(promoAllowed({ ...p, ends_at: "2027-01-01T00:00:00Z" }, "/", "desktop", at)).toBe(false);
    for (const d of ["desktop", "tablet", "mobile"] as const) {
      expect(promoAllowed({ ...p, [`show_${d}`]: false }, "/", d, at)).toBe(false);
    }
    expect(promoAllowed({ ...p, pages: "home" }, "/shop", "desktop", at)).toBe(false);
  });
  it("stays off admin, and off checkout and sign-in unless enabled", () => {
    expect(promoAllowed({ ...p, include_checkout: true }, "/admin/popup", "desktop", at)).toBe(false);
    for (const path of ["/cart", "/checkout", "/auth"]) {
      expect(promoAllowed(p, path, "desktop", at)).toBe(false);
      expect(promoAllowed({ ...p, include_checkout: true }, path, "desktop", at)).toBe(true);
    }
  });
  it("tells devices apart", () => {
    expect(deviceOf(390, 844, true)).toBe("mobile");
    expect(deviceOf(844, 390, true)).toBe("mobile");
    expect(deviceOf(820, 1180, true)).toBe("tablet");
    expect(deviceOf(1180, 820, true)).toBe("tablet");
    expect(deviceOf(1366, 768, false)).toBe("desktop");
  });
  it("respects frequency", () => {
    expect(promoDue("session", at, at)).toBe(false);
    expect(promoDue("once", at, at + 1e10)).toBe(false);
    expect(promoDue("daily", at, at + 86_400_000)).toBe(true);
    expect(promoDue("every_visit", at, at)).toBe(true);
  });
});
