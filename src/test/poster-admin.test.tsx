import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PosterCard } from "@/components/admin/PosterAdmin";

const insert = vi.fn(() => ({ select: async () => ({ data: [{ id: "1" }], error: null }) }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: () => ({ insert }) } }));
vi.mock("@/lib/media", () => ({ uploadImage: vi.fn() }));
afterEach(cleanup);

describe("offer poster", () => {
  it("saves a linked poster only after it loads", async () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <PosterCard />
      </QueryClientProvider>,
    );
    fireEvent.change(screen.getByPlaceholderText(/cloudinary/), {
      target: { value: "https://example.com/p.jpg" },
    });
    const save = screen.getByRole("button", { name: "Save changes" });
    expect(save).toHaveProperty("disabled", true);
    fireEvent.load(screen.getByAltText("Preview of Offer poster"));
    fireEvent.click(save);
    await waitFor(() =>
      expect(insert).toHaveBeenCalledWith({
        title: "Offer poster",
        image_url: "https://example.com/p.jpg",
        is_active: true,
      }),
    );
  });
});
