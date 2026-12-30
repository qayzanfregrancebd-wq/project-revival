export interface Promo {
  enabled: boolean;
  image_path: string | null;
  frequency: "every_visit" | "session" | "daily" | "once";
  delay_seconds: number;
  starts_at: string | null;
  ends_at: string | null;
  pages: "home" | "all";
  device: "both" | "mobile" | "desktop";
  include_checkout: boolean;
}

export const promoImageUrl = (path: string) => `/api/media/${path}`;

const under = (path: string, base: string) => path === base || path.startsWith(`${base}/`);

/** Whether the popup may appear on this page and screen right now. */
export function promoAllowed(p: Promo, path: string, mobile: boolean, now: number): boolean {
  if (!p.enabled || !p.image_path) return false;
  if (p.starts_at && Date.parse(p.starts_at) > now) return false;
  if (p.ends_at && Date.parse(p.ends_at) <= now) return false;
  if ((p.device === "mobile" && !mobile) || (p.device === "desktop" && mobile)) return false;
  if (under(path, "/admin")) return false;
  if (["/auth", "/checkout", "/cart", "/login", "/signup"].some((b) => under(path, b))) return p.include_checkout;
  return p.pages === "all" || path === "/";
}

/** Whether a visitor who last saw this poster at `seenAt` should see it again. */
export function promoDue(frequency: Promo["frequency"], seenAt: number | null, now: number): boolean {
  if (frequency === "every_visit" || seenAt === null) return true;
  return frequency === "daily" && now - seenAt >= 86_400_000;
}
