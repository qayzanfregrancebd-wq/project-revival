import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ProductImagesField } from "@/components/admin/ProductImagesField";

vi.mock("@/lib/media", () => ({
  uploadImage: vi.fn(async () => ({ media_id: "m1", url: "/api/media/perfumes/a.png" })),
}));
vi.mock("@/components/admin/MediaLibrary", () => ({ MediaPicker: () => null }));
afterEach(cleanup);

const openLink = (value: string) => {
  fireEvent.click(screen.getByRole("tab", { name: "Add Image URL" }));
  fireEvent.change(screen.getByLabelText("Image URL"), { target: { value } });
};

describe("adding perfume pictures", () => {
  it("adds an uploaded file", async () => {
    const onChange = vi.fn();
    render(<ProductImagesField images={[]} onChange={onChange} />);
    fireEvent.change(screen.getByLabelText("Upload pictures", { selector: "input" }), {
      target: { files: [new File(["x"], "a.png", { type: "image/png" })] },
    });
    await waitFor(() =>
      expect(onChange).toHaveBeenCalledWith([{ media_id: "m1", url: "/api/media/perfumes/a.png" }]),
    );
  });
  it("adds a link only after its preview loads", () => {
    const onChange = vi.fn();
    render(<ProductImagesField images={[]} onChange={onChange} />);
    openLink("https://example.com/a.jpg");
    const add = screen.getByRole("button", { name: "Add picture" });
    expect(add).toHaveProperty("disabled", true);
    fireEvent.load(screen.getByAltText("Preview of the linked picture"));
    fireEvent.click(add);
    expect(onChange).toHaveBeenCalledWith([{ media_id: null, url: "https://example.com/a.jpg" }]);
  });
  it("explains a broken or invalid link", () => {
    render(<ProductImagesField images={[]} onChange={vi.fn()} />);
    openLink("nonsense");
    expect(screen.getByRole("alert").textContent).toContain("https://");
    openLink("https://example.com/missing.jpg");
    fireEvent.error(screen.getByAltText("Preview of the linked picture"));
    expect(screen.getByRole("alert").textContent).toContain("could not load");
  });
});
