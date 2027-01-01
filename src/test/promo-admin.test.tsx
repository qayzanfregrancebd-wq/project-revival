import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PromoAdmin } from "@/components/admin/PromoAdmin";

const row = { enabled: false, image_path: null, frequency: "session", delay_seconds: 3, starts_at: null, ends_at: null, pages: "all", show_desktop: true, show_tablet: true, show_mobile: true, include_checkout: false, corner_radius: 20 };
const update = vi.fn((_: object) => ({ eq: () => ({ select: async () => ({ data: [{ id: 1 }], error: null }) }) }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { from: () => ({ update, select: () => ({ eq: () => ({ single: async () => ({ data: row, error: null }) }) }) }) },
}));
vi.mock("@/lib/promo.functions", () => ({ getPromo: vi.fn() }));
afterEach(cleanup);

describe("popup manager", () => {
  it("loads settings and saves a linked poster with its corners", async () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <PromoAdmin />
      </QueryClientProvider>,
    );
    const url = "https://example.com/p.jpg";
    fireEvent.change(await screen.findByPlaceholderText(/cloudinary/), { target: { value: url } });
    fireEvent.load(screen.getByAltText("Linked poster, not yet saved"));
    fireEvent.change(screen.getByRole("slider"), { target: { value: "32" } });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
    await waitFor(() => expect(update).toHaveBeenCalledWith(expect.objectContaining({ image_path: url, corner_radius: 32 })));
  });
});
