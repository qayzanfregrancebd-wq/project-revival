/** WhatsApp link with a prefilled message. Without a saved number it opens WhatsApp's own contact picker. */
export function whatsappLink(number: string, message: string): string {
  const digits = number.replace(/\D/g, "");
  const text = encodeURIComponent(message.slice(0, 1000));
  return digits ? `https://wa.me/${digits}?text=${text}` : `https://wa.me/?text=${text}`;
}
