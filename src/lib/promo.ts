export interface Promo {
  enabled: boolean;
  image_path: string | null;
  frequency: "every_visit" | "session" | "daily" | "once";
  delay_seconds: number;
  starts_at: string | null;
  ends_at: string | null;
  pages: "home" | "all";
  show_desktop: boolean;
  show_tablet: boolean;
  show_mobile: boolean;
  include_checkout: boolean;
  /** Rounded corners of the popup, in pixels. */
  corner_radius?: number;
  /** Where a click on the popup picture goes. Empty: the picture is not clickable. */
  link_url?: string | null;
}

/** `path` is an uploaded file in storage, or a pasted https link. */
export const promoImageUrl = (path: string) => (path.startsWith("https://") ? path : `/api/media/${path}`);

export type Device = "desktop" | "tablet" | "mobile";

/** Screen size decides the device; touch input keeps sideways phones and large tablets in their own group. */
export function deviceOf(width: number, height: number, touch: boolean): Device {
  if (width < 768 || (touch && Math.min(width, height) < 600)) return "mobile";
  if (width < 1024 || (touch && width <= 1366)) return "tablet";
  return "desktop";
}

const under = (path: string, base: string) => path === base || path.startsWith(`${base}/`);

/** Whether the popup may appear on this page and screen right now. */
export function promoAllowed(p: Promo, path: string, device: Device, now: number): boolean {
  if (!p.enabled || !p.image_path) return false;
  if (p.starts_at && Date.parse(p.starts_at) > now) return false;
  if (p.ends_at && Date.parse(p.ends_at) <= now) return false;
  if (!p[`show_${device}`]) return false;
  if (under(path, "/admin")) return false;
  if (["/auth", "/checkout", "/cart", "/login", "/signup"].some((b) => under(path, b))) return p.include_checkout;
  return p.pages === "all" || path === "/";
}

/** Whether a visitor who last saw this poster at `seenAt` should see it again. */
export function promoDue(frequency: Promo["frequency"], seenAt: number | null, now: number): boolean {
  if (frequency === "every_visit" || seenAt === null) return true;
  return frequency === "daily" && now - seenAt >= 86_400_000;
}
