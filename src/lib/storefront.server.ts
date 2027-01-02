import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { discountedPrice, type ProductDiscount } from "./discounts";
import { sellableStock } from "./inventory";
import type { DiscountType, Offer, OfferType, Product, Settings } from "./pricing";
import { safeSocialUrl } from "./social";
import { brandsOf } from "./brands";
import { genderOf } from "./gender";
import { hasProfile, parseFragrance } from "./fragrance";

export type Db = SupabaseClient<Database>;

/** Read-only client for public data; row-level rules decide what visitors can see. */
export function publicClient(): Db {
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
  return createClient<Database>(process.env["SUPABASE_URL"]!, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const h = new Headers(init?.headers);
        if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) h.delete("Authorization");
        h.set("apikey", key);
        return fetch(input, { ...init, headers: h });
      },
    },
  });
}

/** The generated types do not list this column yet; rows saved before it existed count once. */
const multiplierOf = (row: object): number => (row as { multiplier?: number }).multiplier ?? 1;

/** Only sent to the browser when there is something to show. */
const fragranceOf = (row: object) => {
  const profile = parseFragrance((row as { fragrance?: unknown }).fragrance);
  return hasProfile(profile) ? profile : undefined;
};

export async function loadCatalog(db: Db): Promise<{ products: Product[]; offers: Offer[]; settings: Settings }> {
  const [p, o, s, ml, d] = await Promise.all([
    db.from("products").select("*, product_sizes(*), product_images(url, position, is_primary)").eq("is_active", true).order("created_at").order("id"),
    db.from("offers").select("*, offer_products(product_id)").eq("is_active", true).order("created_at").order("id"),
    db.from("store_settings").select("*").eq("id", 1).maybeSingle(),
    sellableStock(db),
    (db as unknown as SupabaseClient).from("product_discounts").select("*").eq("enabled", true),
  ]);
  // Without the discount table the shop still opens, at regular prices.
  if (d.error) console.error(d.error.message);
  const discountOf = new Map(((d.data ?? []) as ProductDiscount[]).map((x) => [x.product_id, x]));
  if (p.error) throw new Error(p.error.message);
  if (o.error) throw new Error(o.error.message);
  if (s.error) throw new Error(s.error.message);
  return {
    products: p.data.map((r) => {
      const sellableMl = ml.get(r.id) ?? 0;
      return {
      sellableMl,
      id: r.id,
      slug: r.slug,
      name: r.name,
      brand: r.brand,
      brands: brandsOf(r),
      category: r.category,
      scentFamily: r.scent_family,
      gender: genderOf((r as { gender?: unknown }).gender),
      notes: r.notes,
      description: r.description,
      fragrance: fragranceOf(r),
      imageKey: r.image_key,
      imageUrl: r.image_url,
      images: [...r.product_images].sort((x, y) => Number(y.is_primary) - Number(x.is_primary) || x.position - y.position).map((x) => x.url),
      isFeatured: r.is_featured,
      sizes: r.product_sizes
        .map((z) => ({ id: z.id, ml: z.size_ml, multiplier: multiplierOf(z), price: z.price, stock: Math.floor(sellableMl / z.size_ml), salePrice: discountedPrice(discountOf.get(r.id), z.id, z.price) }))
        .sort((x, y) => x.ml - y.ml || x.multiplier - y.multiplier),
      };
    }),
    offers: o.data.map((r) => ({
      id: r.id,
      title: r.title,
      description: r.description,
      offerType: r.offer_type as OfferType,
      discountType: r.discount_type as DiscountType,
      discountValue: r.discount_value,
      couponCode: r.coupon_code,
      minOrderAmount: r.min_order_amount,
      startsAt: r.starts_at,
      endsAt: r.ends_at,
      isActive: r.is_active,
      isSample: r.is_sample,
      productIds: r.offer_products.map((x) => x.product_id),
      posterUrl: r.poster_url ?? undefined,
      posterAlt: r.poster_alt || r.title,
      posterOrder: r.poster_order ?? 0,
      linkUrl: r.link_url ?? undefined,
    })),
    settings: {
      deliveryInside: s.data?.delivery_inside_dhaka ?? 0,
      deliveryOutside: s.data?.delivery_outside_dhaka ?? 0,
      whatsappNumber: s.data?.whatsapp_number ?? "",
      facebookUrl: safeSocialUrl("facebook", s.data?.facebook_url),
      instagramUrl: safeSocialUrl("instagram", s.data?.instagram_url),
    },
  };
}
