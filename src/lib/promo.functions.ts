import { createServerFn } from "@tanstack/react-start";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Promo } from "./promo";
import { publicClient } from "./storefront.server";

/** The live popup as a visitor may see it (row-level rules apply), or null. Never breaks the page. */
export const getPromo = createServerFn({ method: "GET" }).handler(async (): Promise<Promo | null> => {
  const db = publicClient() as unknown as SupabaseClient;
  const { data, error } = await db.from("promo_popup").select("*").eq("id", 1).maybeSingle();
  if (error) console.error(error);
  return (data as Promo | null) ?? null;
});
