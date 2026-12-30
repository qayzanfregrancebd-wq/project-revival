import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { SettingsAdmin } from "@/components/admin/OrdersAdmin";

const db = vi.hoisted(() => ({ row: {} as Record<string, unknown>, update: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: () => ({
      select: () => ({ eq: () => ({ single: async () => ({ data: db.row, error: null }) }) }),
      update: (values: unknown) => {
        db.update(values);
        return { eq: () => ({ select: () => ({ single: async () => ({ error: null }) }) }) };
      },
    }),
  },
}));
vi.mock("@tanstack/react-router", () => ({ useRouter: () => ({ invalidate: vi.fn() }) }));

const base = {
  id: 1,
  delivery_inside_dhaka: 70,
  delivery_outside_dhaka: 130,
  whatsapp_number: "8801712345678",
};
const kept = {
  delivery_inside_dhaka: 70,
  delivery_outside_dhaka: 130,
  whatsapp_number: "8801712345678",
};

async function open() {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <SettingsAdmin />
    </QueryClientProvider>,
  );
  await screen.findByDisplayValue("8801712345678");
  return {
    fb: screen.getByLabelText(/facebook page url/i),
    ig: screen.getByLabelText(/instagram page url/i),
  };
}
const save = () => fireEvent.click(screen.getByRole("button", { name: "Save settings" }));

describe("Store Settings social links", () => {
  beforeEach(() => {
    db.row = { ...base, facebook_url: "", instagram_url: "https://www.instagram.com/old/" };
    db.update.mockClear();
  });
  afterEach(cleanup);

  it("saves new and removed links together with the other settings", async () => {
    const { fb, ig } = await open();
    fireEvent.change(fb, { target: { value: "www.facebook.com/q" } });
    fireEvent.change(ig, { target: { value: "" } });
    save();
    await waitFor(() =>
      expect(db.update).toHaveBeenCalledWith({
        ...kept,
        facebook_url: "https://www.facebook.com/q",
        instagram_url: "",
      }),
    );
  });

  it("saves nothing while a link is invalid", async () => {
    const { fb } = await open();
    fireEvent.change(fb, { target: { value: "https://example.com/page" } });
    save();
    expect(await screen.findByRole("alert")).toHaveTextContent("Facebook");
    expect(db.update).not.toHaveBeenCalled();
  });

  it("still saves the other settings before the database update is applied", async () => {
    db.row = { ...base };
    const { fb } = await open();
    expect(fb).toBeDisabled();
    save();
    await waitFor(() => expect(db.update).toHaveBeenCalledWith(kept));
  });
});
