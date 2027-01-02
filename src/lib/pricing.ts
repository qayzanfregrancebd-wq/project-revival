// Pure pricing rules shared by the storefront (display) and the server (final order total).

export type OfferType = "discount" | "combo" | "decant" | "free_delivery";
export type DiscountType = "percentage" | "fixed";
export type Area = "inside" | "outside";

export interface ProductSize {
  id: string;
  ml: number;
  /** How many vials of `ml` this option holds. Missing means 1. */
  multiplier?: number | undefined;
  price: number;
  /** How many of this size the shared stock can fill. */
  stock: number;
  /** The perfume's own discounted price for this size, when its discount is on. */
  salePrice?: number | undefined;
}

/** "6 ml", or "6 ml × 3" for a multiple. */
export const sizeLabel = (ml: number, multiplier = 1): string => (multiplier > 1 ? `${ml} ml × ${multiplier}` : `${ml} ml`);
/** Millilitres one of this option takes from stock. The multiplier is a label only, for now. */
export const unitMl = (s: { ml: number; multiplier?: number | undefined }): number => s.ml;

export interface Product {
  id: string;
  slug: string;
  name: string;
  brand: string;
  /** Every brand; the first one is also `brand`. */
  brands?: string[] | undefined;
  category: string;
  scentFamily: string;
  /** null or missing until the admin chooses one. */
  gender?: import("./gender").Gender | null;
  notes: string;
  description: string;
  /** Accords, notes, wear and performance, when the admin has filled them in. */
  fragrance?: import("./fragrance").Fragrance | undefined;
  imageKey: string;
  imageUrl: string | null;
  /** Uploaded pictures, main one first. Empty when the perfume has none. */
  images: string[];
  isFeatured: boolean;
  /** Millilitres available to sell, shared by every size. */
  sellableMl: number;
  /** Decant sizes: the only thing sold. A perfume without sizes cannot be bought. */
  sizes: ProductSize[];
}

export interface Offer {
  id: string;
  title: string;
  description: string;
  offerType: OfferType;
  discountType: DiscountType;
  discountValue: number;
  couponCode: string | null;
  minOrderAmount: number;
  startsAt: string;
  endsAt: string | null;
  isActive: boolean;
  isSample: boolean;
  productIds: string[];
  /** A ready-made poster shown instead of the offer card. */
  posterUrl?: string | undefined;
  posterAlt?: string | undefined;
  posterOrder?: number | undefined;
  linkUrl?: string | undefined;
}

export interface Settings {
  deliveryInside: number;
  deliveryOutside: number;
  whatsappNumber: string;
  /** Social page links; "" hides the icon. */
  facebookUrl: string;
  instagramUrl: string;
}

export interface CartItem {
  productId: string;
  /** The decant size. */
  sizeId: string;
  qty: number;
}

export interface CartLine {
  key: string;
  product: Product;
  size: ProductSize;
  stock: number;
  qty: number;
  originalPrice: number;
  unitPrice: number;
  lineTotal: number;
  offerTitle: string | null;
}

export interface CartTotals {
  lines: CartLine[];
  missing: string[];
  originalSubtotal: number;
  subtotal: number;
  comboDiscount: number;
  discountTotal: number;
  appliedOffers: string[];
  couponApplied: boolean;
  couponError: string | null;
  freeDelivery: boolean;
  deliveryCharge: number;
  total: number;
}

export const MAX_QTY = 20;

export const formatTaka = (n: number) => `৳ ${Math.round(n).toLocaleString("en-US")}`;

export function isOfferLive(o: Offer, now: number): boolean {
  if (!o.isActive) return false;
  if (Date.parse(o.startsAt) > now) return false;
  if (o.endsAt && Date.parse(o.endsAt) <= now) return false;
  return true;
}

export function applyDiscount(price: number, type: DiscountType, value: number): number {
  const next =
    type === "percentage" ? Math.round((price * (100 - Math.min(value, 100))) / 100) : price - value;
  return Math.max(0, next);
}

export const lineKey = (productId: string, sizeId: string) => `${productId}:${sizeId}`;

/** An offer covers the perfumes it names, or every perfume when it names none. */
export function offerCovers(o: Offer, p: Product): boolean {
  if (o.productIds.length > 0) return o.productIds.includes(p.id);
  return true;
}

export function discountLabel(o: Offer): string {
  if (o.offerType === "free_delivery") return "Free delivery";
  return o.discountType === "percentage" ? `-${o.discountValue}%` : `-৳${o.discountValue}`;
}

/** A perfume's own discount, shaped like an offer so badges and price tags treat both alike. */
const ownDiscount = (p: Product, base: number, sale: number): Offer => {
  const percent = Math.max(1, Math.round(((base - sale) / base) * 100));
  return { id: `own:${p.id}`, title: `${percent}% off`, description: "", offerType: "discount", discountType: "percentage", discountValue: percent, couponCode: null, minOrderAmount: 0, startsAt: "1970-01-01T00:00:00Z", endsAt: null, isActive: true, isSample: false, productIds: [p.id] };
};

const isLineOffer = (o: Offer) => o.offerType === "discount" || o.offerType === "decant";

/** Best automatic (no coupon) price for a decant size, or null when it is not on offer. */
export function bestAutoOffer(
  p: Product,
  offers: Offer[],
  now: number,
  size: ProductSize,
): { offer: Offer; price: number } | null {
  const base = size.price;
  let best: { offer: Offer; price: number } | null =
    size.salePrice !== undefined && size.salePrice < base ? { offer: ownDiscount(p, base, size.salePrice), price: size.salePrice } : null;
  for (const o of offers) {
    if (o.couponCode || !isLineOffer(o) || !isOfferLive(o, now) || !offerCovers(o, p)) continue;
    const price = applyDiscount(base, o.discountType, o.discountValue);
    if (price < base && (!best || price < best.price)) best = { offer: o, price };
  }
  return best;
}

export const cheapestSize = (p: Product): ProductSize | null =>
  p.sizes.reduce<ProductSize | null>((min, s) => (!min || s.price < min.price ? s : min), null);

/** Total ml of one perfume in the bag, across all sizes. */
export const bagMl = (items: CartItem[], p: Product): number =>
  items.reduce((sum, i) => (i.productId === p.id ? sum + (p.sizes.find((s) => s.id === i.sizeId)?.ml ?? 0) * i.qty : sum), 0);

/** The first perfume whose bag lines together need more than is available. */
export function shortage(lines: CartLine[]): { product: Product; neededMl: number } | null {
  const need = new Map<string, number>();
  for (const l of lines) need.set(l.product.id, (need.get(l.product.id) ?? 0) + unitMl(l.size) * l.qty);
  const hit = lines.find((l) => (need.get(l.product.id) ?? 0) > l.product.sellableMl);
  return hit ? { product: hit.product, neededMl: need.get(hit.product.id) ?? 0 } : null;
}

export function computeCart(input: {
  items: CartItem[];
  products: Product[];
  offers: Offer[];
  couponCode?: string | null;
  area: Area;
  settings: Settings;
  now: number;
}): CartTotals {
  const { products, settings, now, area } = input;
  const byId = new Map(products.map((p) => [p.id, p]));
  const merged = new Map<string, { item: CartItem; qty: number }>();
  for (const it of input.items) {
    const qty = Math.floor(it.qty);
    if (!(qty > 0)) continue;
    const key = lineKey(it.productId, it.sizeId);
    merged.set(key, { item: it, qty: Math.min(MAX_QTY, (merged.get(key)?.qty ?? 0) + qty) });
  }
  const missing: string[] = [];
  const picked: { key: string; product: Product; size: ProductSize; base: number; qty: number }[] = [];
  for (const [key, { item, qty }] of merged) {
    const product = byId.get(item.productId);
    const size = product?.sizes.find((s) => s.id === item.sizeId);
    if (!product || !size) missing.push(key);
    else picked.push({ key, product, size, base: size.price, qty });
  }
  const originalSubtotal = picked.reduce((s, l) => s + l.base * l.qty, 0);

  const code = (input.couponCode ?? "").trim().toLowerCase();
  const live = input.offers.filter((o) => isOfferLive(o, now));
  const coupon = code ? (live.find((o) => (o.couponCode ?? "").trim().toLowerCase() === code) ?? null) : null;
  let couponError: string | null = null;
  if (code && !coupon) couponError = "This code is not valid or has expired.";
  else if (coupon && originalSubtotal < coupon.minOrderAmount)
    couponError = `Spend ${formatTaka(coupon.minOrderAmount)} or more to use this code.`;
  const couponOk = coupon !== null && couponError === null;

  // Offers usable in this cart: automatic ones, plus the entered coupon.
  const usable = live.filter(
    (o) => (o.couponCode ? couponOk && o.id === coupon?.id : true) && originalSubtotal >= o.minOrderAmount,
  );
  const applied = new Set<string>();
  let couponUsed = false;

  // Each product gets its single best discount; discounts never stack on one product.
  const lines: CartLine[] = picked.map(({ key, product, size, base, qty }) => {
    let unitPrice = size.salePrice !== undefined && size.salePrice < base ? size.salePrice : base;
    let winner: Offer | null = unitPrice < base ? ownDiscount(product, base, unitPrice) : null;
    for (const o of usable) {
      if (!isLineOffer(o) || !offerCovers(o, product)) continue;
      const price = applyDiscount(base, o.discountType, o.discountValue);
      if (price < unitPrice) {
        unitPrice = price;
        winner = o;
      }
    }
    if (winner) {
      applied.add(winner.title);
      if (winner.couponCode) couponUsed = true;
    }
    return {
      key,
      product,
      size,
      stock: size.stock,
      qty,
      originalPrice: base,
      unitPrice,
      lineTotal: unitPrice * qty,
      offerTitle: winner?.title ?? null,
    };
  });
  const subtotal = lines.reduce((s, l) => s + l.lineTotal, 0);

  // Combo: every perfume of the offer must be in the bag; applies once per complete set.
  let comboDiscount = 0;
  for (const o of usable) {
    if (o.offerType !== "combo" || o.productIds.length === 0) continue;
    const set = o.productIds.map((id) => lines.find((l) => l.product.id === id));
    if (set.some((l) => !l)) continue;
    const found = set.filter((l): l is CartLine => Boolean(l));
    const sets = Math.min(...found.map((l) => l.qty));
    const setPrice = found.reduce((s, l) => s + l.unitPrice, 0);
    const off = setPrice - applyDiscount(setPrice, o.discountType, o.discountValue);
    if (off > 0) {
      comboDiscount += off * sets;
      applied.add(o.title);
      if (o.couponCode) couponUsed = true;
    }
  }
  comboDiscount = Math.min(comboDiscount, subtotal);
  const afterDiscounts = subtotal - comboDiscount;

  const freeOffer = live.find(
    (o) =>
      o.offerType === "free_delivery" &&
      (o.couponCode ? couponOk && o.id === coupon?.id : true) &&
      afterDiscounts >= o.minOrderAmount,
  );
  if (freeOffer) {
    applied.add(freeOffer.title);
    if (freeOffer.couponCode) couponUsed = true;
  }
  if (couponOk && !couponUsed && !couponError) couponError = "This code does not apply to the items in your bag.";

  const baseDelivery = area === "inside" ? settings.deliveryInside : settings.deliveryOutside;
  const deliveryCharge = lines.length === 0 || freeOffer ? 0 : baseDelivery;

  return {
    lines,
    missing,
    originalSubtotal,
    subtotal,
    comboDiscount,
    discountTotal: originalSubtotal - afterDiscounts,
    appliedOffers: [...applied],
    couponApplied: couponUsed,
    couponError,
    freeDelivery: Boolean(freeOffer) && lines.length > 0,
    deliveryCharge,
    total: afterDiscounts + deliveryCharge,
  };
}
