import { createServerFn } from "@tanstack/react-start";

/** Enabled posters for visitors. An empty list on failure, so the Offers page still opens. */
export const getPosters = createServerFn({ method: "GET" }).handler(async () => {
  const { publicClient } = await import("./storefront.server");
  const { data, error } = await publicClient()
    .from("offer_posters")
    .select("id, title, image_url")
    .eq("is_active", true)
    .order("created_at");
  if (error) console.error(error);
  return data ?? [];
});
