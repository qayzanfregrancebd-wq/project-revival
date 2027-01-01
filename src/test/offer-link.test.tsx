import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { OfferCard } from "@/components/site/OfferCard";
import type { Offer } from "@/lib/pricing";

const push = vi.fn();
vi.mock("@tanstack/react-router", async (original) => ({ ...(await original<object>()), useRouter: () => ({ history: { push } }) }));
afterEach(() => {
  cleanup();
  push.mockClear();
});

const link = (linkUrl: string) => {
  render(<OfferCard offer={{ title: "Sale", posterUrl: "/p.jpg", linkUrl } as Offer} />);
  return screen.getByRole("link");
};

describe("offer poster link", () => {
  it.each(["/product/oud", `${window.location.origin}/product/oud`])("opens %s inside the app", (url) => {
    const a = link(url);
    expect(a).not.toHaveAttribute("target");
    expect(fireEvent.click(a)).toBe(false);
    expect(push).toHaveBeenCalledWith("/product/oud");
  });
  it("leaves outside links to the browser, in the same tab", () => {
    const a = link("https://example.com/x");
    expect(a).not.toHaveAttribute("target");
    a.addEventListener("click", (e) => e.preventDefault());
    fireEvent.click(a);
    expect(push).not.toHaveBeenCalled();
  });
});
