import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DiscountCard } from "@/components/admin/DiscountAdmin";

const upsert = vi.fn((_: object) => ({ select: async () => ({ data: [{}], error: null }) }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: () => ({ upsert }) } }));
vi.mock("@tanstack/react-router", () => ({ useRouter: () => ({ invalidate: vi.fn() }) }));
afterEach(cleanup);

describe("discount card", () => {
  it("switches on, keeps a typed price and switches off", async () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <DiscountCard
          row={{
            id: "p",
            name: "Oud",
            sizes: [{ id: "s", ml: 3, multiplier: 1, price: 250 }],
            discount: undefined,
          }}
        />
      </QueryClientProvider>,
    );
    fireEvent.change(screen.getByLabelText("Discount percentage for Oud"), {
      target: { value: "10" },
    });
    fireEvent.change(screen.getByLabelText("Discounted price 3 ml Oud"), {
      target: { value: "199" },
    });
    const toggle = screen.getByRole("switch");
    fireEvent.click(toggle);
    await waitFor(() =>
      expect(upsert).toHaveBeenLastCalledWith(
        expect.objectContaining({ enabled: true, percent: 10, manual_prices: { s: 199 } }),
      ),
    );
    await waitFor(() => expect(toggle).toHaveProperty("disabled", false));
    fireEvent.click(toggle);
    await waitFor(() =>
      expect(upsert).toHaveBeenLastCalledWith(expect.objectContaining({ enabled: false })),
    );
  });
});
