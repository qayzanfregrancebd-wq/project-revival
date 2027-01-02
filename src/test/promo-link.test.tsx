import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PromoAdmin } from "@/components/admin/PromoAdmin";
import { PromoModal } from "@/components/site/PromoPopup";

const row = { enabled: false, image_path: null, frequency: "session", delay_seconds: 3, starts_at: null, ends_at: null, pages: "all", show_desktop: true, show_tablet: true, show_mobile: true, include_checkout: false, corner_radius: 20, link_url: "/shop" };
const update = vi.fn((_: object) => ({ eq: () => ({ select: async () => ({ data: [{ id: 1 }], error: null }) }) }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { from: () => ({ update, select: () => ({ eq: () => ({ single: async () => ({ data: row, error: null }) }) }) }) },
}));
vi.mock("@/lib/promo.functions", () => ({ getPromo: vi.fn() }));
afterEach(() => { cleanup(); update.mockClear(); });

const admin = async () => {
  render(<QueryClientProvider client={new QueryClient()}><PromoAdmin /></QueryClientProvider>);
  return screen.findByLabelText(/Destination link/);
};
const save = () => fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

describe("popup destination link", () => {
  it.each([["/product/hawas-ice", "/product/hawas-ice"], ["https://example.com/x", "https://example.com/x"], ["", null]])("saves %j", async (typed, stored) => {
    const input = await admin();
    expect(input).toHaveValue("/shop");
    fireEvent.change(input, { target: { value: typed } });
    save();
    await waitFor(() => expect(update).toHaveBeenCalledWith(expect.objectContaining({ link_url: stored })));
  });

  it.each(["javascript:alert(1)", "//evil.com", "http://example.com", "shop"])("refuses %s", async (bad) => {
    fireEvent.change(await admin(), { target: { value: bad } });
    expect(screen.getByRole("alert")).toBeInTheDocument();
    save();
    expect(update).not.toHaveBeenCalled();
  });

  const modal = (href: string | null) => {
    const push = vi.fn();
    const close = vi.fn();
    render(<PromoModal src="/p.jpg" open onClose={close} href={href} push={push} />);
    return { push, close, a: screen.queryByRole("link") };
  };

  it("opens a shop page inside the app and closes the popup", async () => {
    const { a, push, close } = modal("/product/hawas-ice");
    expect(a).not.toHaveAttribute("target");
    fireEvent.click(a!);
    expect(push).toHaveBeenCalledWith("/product/hawas-ice");
    await waitFor(() => expect(close).toHaveBeenCalled());
  });

  it("leaves outside links to the browser, in the same tab", () => {
    const { a, push } = modal("https://example.com/x");
    expect(a).not.toHaveAttribute("target");
    a!.addEventListener("click", (e) => e.preventDefault());
    fireEvent.click(a!);
    expect(push).not.toHaveBeenCalled();
  });

  it("is not clickable without a link", () => {
    expect(modal(null).a).toBeNull();
  });
});
