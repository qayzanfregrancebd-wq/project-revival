import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

const rows = vi.hoisted((): Record<string, unknown[]> => {
  const product = (id: string, name: string, brand: string) => ({ id, name, brand, slug: id, category: "designer", product_sizes: [{ id: `s${id}`, product_id: id, size_ml: 6, price: 100, multiplier: 1 }], product_images: [], image_url: null, is_active: true });
  const order = (id: string, who: string, phone: string, perfume: string) => ({ id, order_number: `QZ-${id}`, customer_name: who, phone, address: "a", area: "inside", items: [{ name: perfume, size: "6 ml decant", qty: 1, unit_price: 1 }], total: 1, discount: 0, delivery_charge: 0, status: "pending", created_at: "2027-01-01", note: "" });
  const offer = (id: string, title: string, pid: string) => ({ id, title, offer_products: [{ product_id: pid }], discount_value: 0, discount_type: "percentage", offer_type: "discount", starts_at: "2026-01-01", ends_at: null, is_active: true, poster_order: 0, link_url: null });
  return {
    products: [product("ice", "Hawas Ice", "Rasasi"), product("oud", "Royal Oud", "Lattafa")],
    product_sizes: [{ id: "s1", product_id: "ice", size_ml: 6 }, { id: "s2", product_id: "oud", size_ml: 6 }],
    orders: [order("AAA", "Rahim", "01711-111111", "Hawas Ice"), order("BBB", "Karim", "01822222222", "Royal Oud")],
    offers: [offer("1", "Winter deal", "ice"), offer("2", "Summer deal", "oud")],
    perfume_posters: [{ id: "p1", name: "Banner one", image_url: "/api/media/a", link_url: "/product/ice", published: true, position: 0 }, { id: "p2", name: "Banner two", image_url: "/api/media/b", link_url: "/product/oud", published: true, position: 1 }],
    product_discounts: [],
  };
});

vi.mock("@/integrations/supabase/client", () => {
  const from = (table: string) => {
    const chain: Record<string, unknown> = {};
    for (const m of ["select", "order", "limit", "range", "eq"]) chain[m] = () => chain;
    chain["then"] = (done: (v: unknown) => unknown) => Promise.resolve({ data: [...(rows[table] ?? [])], error: null }).then(done);
    return chain;
  };
  const rpc = () => Promise.resolve({ data: [["ice", "Hawas Ice", 100], ["oud", "Royal Oud", 0]].map(([product_id, name, ml]) => ({ product_id, name, physical_ml: ml, reserve_ml: 0, waiting_ml: 0, sold_ml: 0, decanted_ml: 0, sizes: [6] })), error: null });
  return { supabase: { from, rpc } };
});
vi.mock("@tanstack/react-router", async (original) => ({ ...(await original<object>()), useRouter: () => ({ invalidate: vi.fn() }) }));

import { DiscountAdmin } from "@/components/admin/DiscountAdmin";
import { InventoryAdmin } from "@/components/admin/InventoryAdmin";
import { OffersAdmin } from "@/components/admin/OffersAdmin";
import { OrdersAdmin } from "@/components/admin/OrdersAdmin";
import { PerfumeAdmin } from "@/components/admin/PerfumeAdmin";
import { ProductsAdmin } from "@/components/admin/ProductsAdmin";

afterEach(cleanup);
const shown = (text: string) => screen.queryAllByText(text, { exact: false }).some((el) => !el.closest("[hidden]"));
const posterShown = (name: string) => screen.queryAllByDisplayValue(name).some((el) => !el.closest("[hidden]"));

async function open(ui: ReactElement) {
  render(<QueryClientProvider client={new QueryClient()}>{ui}</QueryClientProvider>);
  const box = await screen.findByRole("textbox", { name: /^Search/ });
  return (value: string) => fireEvent.change(box, { target: { value } });
}
/** Types a query and expects exactly one of the two records to stay. */
async function only(type: (v: string) => void, query: string, keep: string, drop: string, visible = shown) {
  type(query);
  await waitFor(() => {
    expect(visible(keep)).toBe(true);
    expect(visible(drop)).toBe(false);
  });
}
async function nothing(type: (v: string) => void) {
  type("zzzz");
  await screen.findByText(/No results found/);
  fireEvent.click(screen.getByRole("button", { name: "Clear search" }));
  await waitFor(() => expect(screen.queryByText(/No results found/)).toBeNull());
}

describe("admin search", () => {
  it("perfumes: name and brand", async () => {
    const type = await open(<ProductsAdmin />);
    await screen.findByText("Hawas Ice");
    await only(type, "hAwAs", "Hawas Ice", "Royal Oud");
    await only(type, "lattafa", "Royal Oud", "Hawas Ice");
    await nothing(type);
  });
  it("inventory: name, brand and status", async () => {
    const type = await open(<InventoryAdmin />);
    await screen.findByText("Hawas Ice");
    await only(type, "rasasi", "Hawas Ice", "Royal Oud");
    await only(type, "out of stock", "Royal Oud", "Hawas Ice");
    await nothing(type);
    fireEvent.click(screen.getByRole("button", { name: "In stock" }));
    expect(shown("Hawas Ice")).toBe(true);
    expect(shown("Royal Oud")).toBe(false);
  });
  it("orders: id, customer, phone and perfume", async () => {
    const type = await open(<OrdersAdmin />);
    await only(type, "qz-bbb", "Karim", "Rahim");
    await only(type, "rahim", "Rahim", "Karim");
    await only(type, "+880 1822", "Karim", "Rahim");
    await only(type, "hawas", "Rahim", "Karim");
    await nothing(type);
  });
  it("offers: title and perfume", async () => {
    const type = await open(<OffersAdmin />);
    await screen.findByText("Winter deal");
    await only(type, "summer", "Summer deal", "Winter deal");
    await only(type, "hawas", "Winter deal", "Summer deal");
    await nothing(type);
  });
  it("perfume section: poster and perfume", async () => {
    const type = await open(<PerfumeAdmin />);
    await screen.findByDisplayValue("Banner one");
    await only(type, "two", "Banner two", "Banner one", posterShown);
    await only(type, "hawas", "Banner one", "Banner two", posterShown);
    await nothing(type);
  });
  it("discounts: perfume and brand", async () => {
    const type = await open(<DiscountAdmin />);
    await screen.findByText("Hawas Ice");
    await only(type, "lattafa", "Royal Oud", "Hawas Ice");
    await nothing(type);
  });
});
