import { describe, expect, it } from "vitest";
import { deleteProblem, imageProblem, isStoredImagePath, storageFolderOf } from "@/lib/image-rules";

describe("picture uploads", () => {
  it("accepts JPG, PNG and WebP", () => {
    for (const type of ["image/jpeg", "image/png", "image/webp"]) expect(imageProblem({ name: "a", type, size: 1000 })).toBeNull();
  });
  it("rejects other file types", () => {
    expect(imageProblem({ name: "a.gif", type: "image/gif", size: 1000 })).toContain("JPG, PNG and WebP");
    expect(imageProblem({ name: "a.svg", type: "image/svg+xml", size: 1000 })).not.toBeNull();
  });
  it("rejects pictures over 5 MB", () => {
    expect(imageProblem({ name: "a.png", type: "image/png", size: 5 * 1024 * 1024 + 1 })).toContain("5 MB");
    expect(imageProblem({ name: "a.png", type: "image/png", size: 5 * 1024 * 1024 })).toBeNull();
  });
  it("only serves generated picture paths", () => {
    expect(isStoredImagePath("perfumes/3b6578d5-8528-4bfe-8833-17a789e8b844.webp")).toBe(true);
    expect(isStoredImagePath("../secrets/3b6578d5-8528-4bfe-8833-17a789e8b844.webp")).toBe(false);
    expect(isStoredImagePath("perfumes/notes.txt")).toBe(false);
  });
});

describe("image library", () => {
  it("lets a picture be deleted only when nothing uses it", () => {
    expect(deleteProblem([])).toBeNull();
    expect(deleteProblem(["Hawas Ice", "Khamrah Qahwa"])).toContain("Hawas Ice, Khamrah Qahwa");
  });
  it("puts a replacement beside the original", () => {
    expect(storageFolderOf("perfumes/0b0e1c2d-aaaa-bbbb-cccc-0123456789ab.jpg")).toBe("perfumes");
    const replaced = `${storageFolderOf("perfumes/0b0e1c2d-aaaa-bbbb-cccc-0123456789ab.jpg")}/0b0e1c2d-aaaa-bbbb-cccc-0123456789ac.png`;
    expect(isStoredImagePath(replaced)).toBe(true);
  });
});
