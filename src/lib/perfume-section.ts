import type { SupabaseClient } from "@supabase/supabase-js";
import { createServerFn } from "@tanstack/react-start";

export interface PerfumePoster {
  id: string;
  name: string;
  image_url: string;
  link_url: string;
  published: boolean;
  position: number;
}
export interface PerfumeSettings {
  enabled: boolean;
  eyebrow: string;
  heading: string;
  subtitle: string;
  description: string;
  view_all_text: string;
  show_view_all: boolean;
  show_arrows: boolean;
  autoplay: boolean;
  autoplay_seconds: number;
  per_desktop: number;
}

/** For visitors. Null while the section is off or cannot be read, so nothing is shown. */
export const getPerfumeSection = createServerFn({ method: "GET" }).handler(async () => {
  const { publicClient } = await import("./storefront.server");
  const db = publicClient() as unknown as SupabaseClient;
  const [s, p] = await Promise.all([
    db.from("perfume_section").select("*").eq("id", 1).maybeSingle(),
    db.from("perfume_posters").select("*").eq("published", true).order("position").order("created_at"),
  ]);
  const settings = s.data as PerfumeSettings | null;
  if (s.error || p.error || !settings?.enabled) return null;
  return { settings, posters: p.data as PerfumePoster[] };
});
