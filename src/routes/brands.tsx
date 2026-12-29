import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { meta, PageHeader, ProductGrid } from "@/components/site/PageHeader";
import { ProductCard } from "@/components/site/ProductCard";
import { useStore } from "@/hooks/use-store";

export const Route = createFileRoute("/brands")({
  head: () => ({ meta: meta("Perfume Brands | Qayzan Fragrance", "Shop perfumes by brand at Qayzan Fragrance: Lattafa, Rasasi, Afnan, Kenzo and Qayzan.") }),
  component: BrandsPage,
});

function BrandsPage() {
  const { products } = useStore();
  const brands = [...new Set(products.map((p) => p.brand))].sort((a, b) => a.localeCompare(b));
  return (
    <>
      <PageHeader eyebrow="The Houses" title="Brands">
        <ul className="flex flex-wrap justify-center gap-x-6 gap-y-1">
          {brands.map((b) => (
            <li key={b}>
              <a href={`#${encodeURIComponent(b)}`} className="nav-link">
                {b}
              </a>
            </li>
          ))}
        </ul>
      </PageHeader>
      <div className="wrap grid gap-[clamp(2.5rem,5vw,5rem)] py-[clamp(2rem,4vw,4rem)]">
        {brands.map((b) => (
          <section key={b} id={encodeURIComponent(b)} className="scroll-mt-24">
            <div className="flex items-end justify-between gap-4 border-b border-border pb-3" data-reveal>
              <h2 className="text-[clamp(2rem,1.5rem+2vw,3.5rem)] text-cream">{b}</h2>
              <Link to="/shop" search={{ q: b }} className="link-arrow shrink-0">
                View all <ArrowRight className="size-4" />
              </Link>
            </div>
            <div className="mt-5">
              <ProductGrid>
                {products
                  .filter((p) => p.brand === b)
                  .map((p, i) => (
                    <ProductCard key={p.id} product={p} index={i} />
                  ))}
              </ProductGrid>
            </div>
          </section>
        ))}
      </div>
    </>
  );
}
