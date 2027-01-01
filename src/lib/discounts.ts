export interface ProductDiscount {
  product_id: string;
  enabled: boolean;
  percent: number;
  manual_prices: Record<string, number>;
}

/** The discounted price of one size, or undefined when it sells at the regular price. */
export function discountedPrice(
  d: ProductDiscount | undefined,
  sizeId: string,
  price: number,
): number | undefined {
  if (!d?.enabled) return undefined;
  const sale = d.manual_prices?.[sizeId] ?? Math.round((price * (100 - d.percent)) / 100);
  return sale > 0 && sale < price ? sale : undefined;
}
