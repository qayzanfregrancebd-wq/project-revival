import { useSyncExternalStore } from "react";
import { formatTaka, sizeLabel } from "@/lib/pricing";

/** Digits only, with the country code, as wa.me expects. Local Bangladeshi mobiles (01XXXXXXXXX) get 880. */
export function whatsappNumber(saved: string): string {
  const digits = saved.replace(/\D/g, "").replace(/^00/, "").replace(/^8800/, "880");
  return /^01\d{9}$/.test(digits) ? `88${digits}` : digits;
}

/** WhatsApp Click to Chat link. Without a saved number it opens WhatsApp's own contact picker. */
export function whatsappLink(number: string, message: string): string {
  // Cut by whole characters: half an emoji would make encodeURIComponent throw.
  const text = encodeURIComponent(Array.from(message).slice(0, 4000).join(""));
  return `https://wa.me/${whatsappNumber(number)}?text=${text}`;
}

export interface OrderItemDetails {
  name: string;
  slug: string;
  ml: number;
  multiplier?: number | undefined;
  qty: number;
  unitPrice: number;
}

/** One perfume in an order message. */
export function orderItemText(item: OrderItemDetails, origin: string): string {
  return [
    `• ${item.name}`,
    `  Size: ${sizeLabel(item.ml, item.multiplier)} decant`,
    `  Quantity: ${item.qty}`,
    `  Price: ${formatTaka(item.unitPrice)} each (${formatTaka(item.unitPrice * item.qty)})`,
    ...(origin ? [`  ${origin}/product/${encodeURIComponent(item.slug)}`] : []),
  ].join("\n");
}

const noSubscribe = () => () => {};

/** The address the visitor is browsing on, for product links in messages. "" while the server renders. */
export function useSiteOrigin(): string {
  return useSyncExternalStore(
    noSubscribe,
    () => window.location.origin,
    () => "",
  );
}
