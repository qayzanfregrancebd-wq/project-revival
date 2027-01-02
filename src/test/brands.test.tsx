import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { BrandInput } from "@/components/admin/BrandInput";
import { addBrand, allBrands, brandsOf, hasBrand } from "@/lib/brands";

afterEach(cleanup);

function Form() {
  const [brands, setBrands] = useState(["Rasasi"]);
  const [typed, setTyped] = useState("");
  return <BrandInput brands={brands} typed={typed} known={["Lattafa"]} onBrands={setBrands} onTyped={setTyped} />;
}
const type = (value: string) => {
  fireEvent.change(screen.getByLabelText("Brand name"), { target: { value } });
  fireEvent.click(screen.getByRole("button", { name: "Add Brand" }));
};

describe("multiple brands", () => {
  it("reads old single-brand records", () => expect(brandsOf({ brand: "Afnan" })).toEqual(["Afnan"]));
  it("refuses blanks and repeats, reusing known spelling", () => {
    expect(addBrand(["Rasasi"], "  rasasi ")).toEqual(["Rasasi"]);
    expect(addBrand(["Rasasi"], "   ")).toEqual(["Rasasi"]);
    expect(addBrand(["Rasasi"], "lattafa", ["Lattafa"])).toEqual(["Rasasi", "Lattafa"]);
  });
  it("filters and lists by any brand", () => {
    const p = { brand: "Rasasi", brands: ["Rasasi", "Afnan"] };
    expect(hasBrand(p, "afnan")).toBe(true);
    expect(allBrands([p, { brand: "Lattafa" }])).toEqual(["Afnan", "Lattafa", "Rasasi"]);
  });
  it("adds and removes chips", () => {
    render(<Form />);
    type("lattafa");
    type("Rasasi");
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    fireEvent.click(screen.getByRole("button", { name: "Remove Rasasi" }));
    expect(screen.getAllByRole("listitem")).toHaveLength(1);
    expect(screen.getByText("Lattafa")).toBeTruthy();
  });
});
