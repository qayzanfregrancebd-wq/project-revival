import { sizeLabel } from "@/lib/pricing";
import { createFileRoute, Link } from "@tanstack/react-router";
import { EmptyState, meta, PageHeader, ProductGrid } from "@/components/site/PageHeader";
import { ProductCard } from "@/components/site/ProductCard";
import { useStore } from "@/hooks/use-store";

export const Route = createFileRoute("/decants")({
  head: () => ({ meta: meta("Perfume Decants 3ml to 30ml | Qayzan Fragrance", "Try before you commit: perfume decants in 3ml, 6ml, 10ml, 15ml and 30ml from Qayzan Fragrance, with Cash on Delivery.") }),
  component: DecantsPage,
});

function DecantsPage() {
  const { products } = useStore();
  const list = products.filter((p) => p.sizes.length > 0);
  const options = list.flatMap((p) => p.sizes);
  const sizes = [...new Map([...options].sort((a, b) => a.ml - b.ml || (a.multiplier ?? 1) - (b.multiplier ?? 1)).map((s) => [sizeLabel(s.ml, s.multiplier), s])).keys()];
  const inStock = (label: string) => options.some((s) => sizeLabel(s.ml, s.multiplier) === label && s.stock > 0);
  return (
    <>
      <PageHeader eyebrow="Try before you commit" title="Decants">
        <p>The same perfume, poured into a smaller bottle. Pick a perfume, then choose your size.</p>
        {sizes.length > 0 ? (
          <ul className="mt-5 flex flex-wrap justify-center gap-2" aria-label="Available sizes">
            {sizes.map((label) => (
              <li key={label} className={`border px-3 py-1.5 text-xs tracking-[0.16em] ${inStock(label) ? "border-copper/50 text-copper" : "border-border text-muted-foreground"}`}>
                {label}{inStock(label) ? "" : " · Out of stock"}
              </li>
            ))}
          </ul>
        ) : null}
      </PageHeader>
      <section className="wrap py-[clamp(2rem,4vw,4rem)]">
        {list.length > 0 ? (
          <ProductGrid>
            {list.map((p, i) => (
              <ProductCard key={p.id} product={p} index={i} />
            ))}
          </ProductGrid>
        ) : (
          <EmptyState title="Decants are on their way">
            <p>No decant sizes are available right now.</p>
            <Link to="/shop" className="btn mt-6">
              Browse perfumes
            </Link>
          </EmptyState>
        )}
      </section>
    </>
  );
}
