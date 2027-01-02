import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ProductsAdmin } from "@/components/admin/ProductsAdmin";
import { FragranceProfile } from "@/components/site/FragranceProfile";
import { cleanFragrance, fragranceProblem, parseFragrance, pictureProblem } from "@/lib/fragrance";

const db = vi.hoisted(() => ({
  rows: [] as Record<string, unknown>[],
  updates: [] as { id: string; row: Record<string, unknown> }[],
}));
vi.mock("@/integrations/supabase/client", () => {
  const from = (table: string) => {
    let data: unknown = table === "products" ? db.rows : [];
    let row: Record<string, unknown> | null = null;
    const chain: Record<string, unknown> = {};
    for (const m of ["select", "order", "limit", "range", "delete", "in", "insert", "single"])
      chain[m] = () => chain;
    chain["update"] = (v: Record<string, unknown>) => ((row = v), chain);
    chain["eq"] = (_: string, id: string) => {
      if (row && table === "products") db.updates.push({ id, row });
      return chain;
    };
    chain["then"] = (done: (v: unknown) => unknown) =>
      Promise.resolve({ data, error: null }).then(done);
    return chain;
  };
  return { supabase: { from, rpc: async () => ({ error: null }) } };
});
vi.mock("@tanstack/react-router", async (original) => ({
  ...(await original<object>()),
  useRouter: () => ({ invalidate: vi.fn() }),
}));

// The switches in the form measure themselves; the test browser cannot.
vi.stubGlobal(
  "ResizeObserver",
  class {
    observe() {}
    unobserve() {}
    disconnect() {}
  },
);

const full = {
  accords: [
    { name: "Sweet", color: "#aa3344", strength: 90 },
    { name: "Woody", color: "#665533", strength: 40 },
  ],
  notes: {
    top: [{ name: "Bergamot", image: "https://img.example/b.jpg" }],
    middle: [],
    base: [{ name: "Vanilla", image: "" }],
  },
  wear: { winter: { enabled: true, value: 80 }, day: { enabled: false, value: 30 } },
  longevity: { enabled: true, level: 3, spread: [] },
  sillage: { enabled: false, level: 2 },
};
const perfume = (id: string, name: string, fragrance: unknown) => ({
  id,
  name,
  slug: id,
  brand: "Q",
  category: "designer",
  scent_family: "Woody",
  gender: "unisex",
  notes: "",
  description: "",
  is_featured: false,
  is_active: true,
  image_url: null,
  product_images: [],
  product_sizes: [{ id: `s${id}`, product_id: id, size_ml: 6, multiplier: 1, price: 100 }],
  fragrance,
});

describe("fragrance data", () => {
  it("shows nothing invented for an empty perfume", () => {
    const empty = parseFragrance(undefined);
    expect(cleanFragrance(empty)).toEqual({});
    const { container } = render(<FragranceProfile profile={empty} />);
    expect(container).toBeEmptyDOMElement();
    cleanup();
  });

  it("refuses temporary and unsafe picture addresses", () => {
    for (const bad of [
      "blob:https://x/1",
      "data:image/png;base64,AA",
      "javascript:alert(1)",
      "http://x.example/a.jpg",
    ])
      expect(pictureProblem(bad)).not.toBeNull();
    expect(pictureProblem("/api/media/notes/12345678-1234-1234-1234-123456789012.webp")).toBeNull();
    const f = parseFragrance({ accords: [{ name: "Amber", color: "red;x", strength: 500 }] });
    expect(f.accords[0]).toEqual({ name: "Amber", color: "#a9825a", strength: 100 });
    expect(fragranceProblem(parseFragrance({ wear: { fall: { enabled: true } } }))).toContain(
      "Fall",
    );
  });

  it("shows only what was filled in and switched on", () => {
    render(<FragranceProfile profile={parseFragrance(full)} />);
    for (const t of [
      "Main Accords",
      "Fragrance Notes",
      "When To Wear",
      "Performance",
      "Bergamot",
      "Winter",
    ])
      expect(screen.getByText(t)).toBeInTheDocument();
    expect(screen.queryByText("Middle Notes")).not.toBeInTheDocument();
    expect(screen.queryByText("Day")).not.toBeInTheDocument();
    expect(screen.queryByTestId("sillage")).not.toBeInTheDocument();
    cleanup();
  });
});

describe("Edit perfume fragrance managers", () => {
  beforeEach(() => {
    db.rows = [perfume("one", "Alpha", full), perfume("two", "Beta", {})];
    db.updates = [];
  });
  afterEach(cleanup);

  const edit = async (index: number) => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <ProductsAdmin />
      </QueryClientProvider>,
    );
    fireEvent.click((await screen.findAllByRole("button", { name: "Edit" }))[index]!);
  };
  const save = () => fireEvent.click(screen.getByRole("button", { name: "Save perfume" }));

  it("loads saved data and saves changes to that perfume only", async () => {
    await edit(0);
    expect(screen.getByLabelText("Name of accord 1")).toHaveValue("Sweet");
    fireEvent.click(screen.getByRole("button", { name: "Move accord 2 up" }));
    fireEvent.change(screen.getByLabelText("Image URL of top note 1"), {
      target: { value: "https://img.example/new.jpg" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Delete base note 1" }));
    save();
    await waitFor(() => expect(db.updates).toHaveLength(1));
    const saved = db.updates[0]!;
    const f = parseFragrance(saved.row["fragrance"]);
    expect(saved.id).toBe("one");
    expect(f.accords.map((a) => a.name)).toEqual(["Woody", "Sweet"]);
    expect(f.notes.top[0]!.image).toBe("https://img.example/new.jpg");
    expect(f.notes.base).toEqual([]);
    expect(f.wear.day).toEqual({ enabled: false, value: 30 });
  });

  it("does not save a blob address, and asks before discarding changes", async () => {
    await edit(1);
    fireEvent.click(screen.getByRole("button", { name: "Add ingredient to Top Notes" }));
    const note = screen.getByTestId("top-note");
    fireEvent.change(within(note).getByLabelText("Name of top note 1"), {
      target: { value: "Rose" },
    });
    fireEvent.change(within(note).getByLabelText("Image URL of top note 1"), {
      target: { value: "blob:https://x/1" },
    });
    save();
    await waitFor(() =>
      expect(screen.getAllByRole("alert").some((a) => a.textContent?.startsWith("Top Notes"))).toBe(
        true,
      ),
    );
    expect(db.updates).toHaveLength(0);
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.getByText("You have unsaved changes.")).toBeInTheDocument();
    expect(screen.getByLabelText("Name of top note 1")).toHaveValue("Rose");
  });
});
