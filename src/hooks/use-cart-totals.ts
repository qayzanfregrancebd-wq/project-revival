import { useMemo } from "react";
import { computeCart, type Area } from "@/lib/pricing";
import { useCart } from "./use-cart";
import { useStore } from "./use-store";

/** Bag totals for display. The server recalculates the same rules when the order is placed. */
export function useCartTotals(area: Area) {
  const { items, coupon } = useCart();
  const { products, offers, settings, now } = useStore();
  return useMemo(
    () => computeCart({ items, products, offers, couponCode: coupon || null, area, settings, now }),
    [items, products, offers, coupon, area, settings, now],
  );
}
