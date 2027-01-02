import { X } from "lucide-react";
import { toast } from "sonner";
import { addBrand, MAX_BRANDS, sameBrand } from "@/lib/brands";

interface Props {
  brands: string[];
  typed: string;
  known: string[];
  onBrands: (brands: string[]) => void;
  onTyped: (typed: string) => void;
}

export function BrandInput({ brands, typed, known, onBrands, onTyped }: Props) {
  const add = () => {
    if (!typed.trim()) return;
    if (brands.some((b) => sameBrand(b, typed))) toast.error("That brand is already added.");
    else if (brands.length >= MAX_BRANDS) toast.error(`A perfume can have up to ${MAX_BRANDS} brands.`);
    else onBrands(addBrand(brands, typed, known));
    onTyped("");
  };
  return (
    <fieldset className="grid min-w-0 gap-2">
      <legend className="mb-1.5 text-xs uppercase tracking-[0.16em] text-muted-foreground">Brands</legend>
      {brands.length > 0 ? (
        <ul className="flex flex-wrap gap-2" aria-label="Selected brands">
          {brands.map((b) => (
            <li key={b} className="flex min-w-0 items-center border border-copper/60 bg-copper/10 pl-3 text-sm text-cream">
              <span className="min-w-0 break-words">{b}</span>
              <button type="button" aria-label={`Remove ${b}`} className="grid size-9 shrink-0 place-items-center text-muted-foreground hover:text-copper" onClick={() => onBrands(brands.filter((x) => x !== b))}>
                <X className="size-3.5" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <div className="flex gap-2">
        <input
          className="field min-w-0 flex-1"
          aria-label="Brand name"
          placeholder="Type a brand name"
          list="known-brands"
          maxLength={80}
          value={typed}
          onChange={(e) => onTyped(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== "Enter") return;
            e.preventDefault(); // Enter adds the brand; it must not save the whole form.
            add();
          }}
        />
        <button type="button" className="btn-ghost shrink-0" onClick={add}>
          Add Brand
        </button>
      </div>
      <datalist id="known-brands">
        {known.filter((k) => !brands.some((b) => sameBrand(b, k))).map((k) => (
          <option key={k} value={k} />
        ))}
      </datalist>
    </fieldset>
  );
}
