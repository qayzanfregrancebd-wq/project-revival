import { describe, expect, it } from "vitest";

import { orderItemText, whatsappLink, whatsappNumber } from "@/components/site/whatsapp";

describe("WhatsApp click to chat", () => {
  it.each([
    "+880 1712-345678",
    "008801712345678",
    "01712345678",
    "+880 (0)1712 345678",
    "8801712345678",
  ])("formats %s", (saved) => {
    expect(whatsappNumber(saved)).toBe("8801712345678");
  });

  it("puts every order detail into an encoded wa.me link", () => {
    const text = orderItemText(
      { name: "Asad & Co #1", slug: "asad-bourbon", ml: 6, qty: 2, unitPrice: 450 },
      "https://shop.example",
    );
    const url = new URL(whatsappLink("01712345678", text));
    expect(url.origin + url.pathname).toBe("https://wa.me/8801712345678");
    const sent = url.searchParams.get("text")!;
    for (const part of [
      "Asad & Co #1",
      "6 ml",
      "Quantity: 2",
      "৳ 450",
      "৳ 900",
      "https://shop.example/product/asad-bourbon",
    ])
      expect(sent).toContain(part);
  });

  it("never fails on a long message with emoji", () => {
    expect(() => whatsappLink("", `a${"🌸".repeat(5000)}`)).not.toThrow();
  });
});
