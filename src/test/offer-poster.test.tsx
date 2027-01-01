import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { OffersAdmin } from "@/components/admin/OffersAdmin";

const insert = vi.fn((_: object) => ({
  select: async () => ({ data: [{ id: "1" }], error: null }),
}));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: () => ({
      insert,
      select: () => ({ order: () => ({ order: async () => ({ data: [], error: null }) }) }),
    }),
  },
}));
vi.mock("@tanstack/react-router", () => ({ useRouter: () => ({ invalidate: vi.fn() }) }));
vi.mock("@/lib/media", () => ({ uploadImage: vi.fn() }));
vi.stubGlobal(
  "ResizeObserver",
  class {
    observe() {}
    unobserve() {}
    disconnect() {}
  },
);
afterEach(cleanup);

describe("poster offers", () => {
  it("publishes a linked poster that changes no price", async () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <OffersAdmin />
      </QueryClientProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "New offer" }));
    expect(screen.queryByText(/none ticked/)).toBeNull();
    fireEvent.change(screen.getByLabelText("Title"), { target: { value: "Winter sale" } });
    fireEvent.click(screen.getByRole("button", { name: "Image URL" }));
    fireEvent.change(screen.getByPlaceholderText(/cloudinary/), {
      target: { value: "https://example.com/p.jpg" },
    });
    fireEvent.load(screen.getByAltText("Poster preview"));
    fireEvent.click(screen.getByRole("button", { name: "Save offer" }));
    await waitFor(() =>
      expect(insert).toHaveBeenCalledWith(
        expect.objectContaining({
          poster_url: "https://example.com/p.jpg",
          discount_value: 0,
          coupon_code: null,
        }),
      ),
    );
  });
});
