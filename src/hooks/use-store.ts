import { getRouteApi } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { bestAutoOffer, isOfferLive, type Product, type ProductSize } from "@/lib/pricing";

const rootApi = getRouteApi("__root__");

/** Catalogue, live offers and settings. Offers drop out by themselves once their end date passes. */
export function useStore() {
  const data = rootApi.useLoaderData();
  const [now, setNow] = useState(data.serverNow);
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);
  const offers = useMemo(() => data.offers.filter((o) => isOfferLive(o, now)), [data.offers, now]);
  return useMemo(
    () => ({
      products: data.products,
      offers,
      settings: data.settings,
      now,
      saleOf: (p: Product, size: ProductSize) => bestAutoOffer(p, offers, now, size),
    }),
    [data.products, data.settings, offers, now],
  );
}
