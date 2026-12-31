import { createFileRoute, Link } from "@tanstack/react-router";
import { EmptyState, meta, PageHeader, ProductGrid } from "@/components/site/PageHeader";
import { OfferCard } from "@/components/site/OfferCard";
import { ProductCard } from "@/components/site/ProductCard";
import { useStore } from "@/hooks/use-store";
import { getPosters } from "@/lib/posters.functions";
import { cheapestSize, type OfferType, type Product } from "@/lib/pricing";

interface DiscountedRow {
  product: Product;
  kind: OfferType;
}

const TABS: { id: OfferType | "all"; label: string }[] = [
  { id: "all", label: "All" },
  { id: "discount", label: "Discounts" },
  { id: "combo", label: "Combo" },
  { id: "decant", label: "Decant Deals" },
  { id: "free_delivery", label: "Free Delivery" },
];
const isTab = (v: unknown): v is OfferType => v === "discount" || v === "combo" || v === "decant" || v === "free_delivery";

export const Route = createFileRoute("/offers")({
  validateSearch: (s: Record<string, unknown>): { type?: OfferType } => {
    const type = s["type"];
    return isTab(type) ? { type } : {};
  },
  head: () => ({ meta: meta("Offers | Qayzan Fragrance", "Current perfume offers at Qayzan Fragrance: discounts, combos, decant deals and free delivery.") }),
  // Always asked again, so a disabled poster is not shown from an old copy.
  loader: () => getPosters(),
  staleTime: 0,
  gcTime: 0,
  component: OffersPage,
});

function OffersPage() {
  const { offers, products, saleOf } = useStore();
  const { type } = Route.useSearch();
  const posters = Route.useLoaderData();
  const tab = type ?? "all";
  const shown = offers.filter((o) => tab === "all" || o.offerType === tab);

  // Perfumes whose decants have a lower price right now.
  const discounted = products.flatMap((p): DiscountedRow[] => {
    const size = cheapestSize(p);
    const sale = size ? saleOf(p, size) : null;
    return sale ? [{ product: p, kind: sale.offer.offerType }] : [];
  });
  const shownProducts = discounted.filter((d) => tab === "all" || d.kind === tab);

  return (
    <>
      <PageHeader eyebrow="Limited time" title="Exclusive Offers">
        <p>
          {offers.length > 0
            ? `${offers.length} ${offers.length === 1 ? "offer is" : "offers are"} running now. Discounts apply by themselves in your bag.`
            : "New offers are announced here first."}
        </p>
      </PageHeader>

      <section className="wrap py-[clamp(2rem,4vw,4rem)]">
        {posters.length > 0 ? (
          <div className="mx-auto mb-10 grid max-w-4xl gap-6">
            {posters.map((p) => (
              <img key={p.id} src={p.image_url} alt={p.title} className="h-auto w-full rounded-2xl" />
            ))}
          </div>
        ) : null}

        {offers.length === 0 && posters.length > 0 ? null : offers.length === 0 ? (
          <EmptyState title="No offers right now">
            <p>We don't have a running offer at the moment. Check back soon, or explore the full collection.</p>
            <Link to="/shop" className="btn mt-6">
              Shop perfumes
            </Link>
          </EmptyState>
        ) : (
          <>
            <div role="tablist" aria-label="Offer type" className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:justify-center sm:px-0">
              {TABS.map((t) => {
                const on = tab === t.id;
                return (
                  <Link
                    key={t.id}
                    to="/offers"
                    search={t.id === "all" ? {} : { type: t.id }}
                    role="tab"
                    aria-selected={on}
                    resetScroll={false}
                    className={`inline-flex min-h-11 shrink-0 items-center border px-4 text-xs uppercase tracking-[0.16em] transition-colors ${
                      on ? "border-copper bg-copper text-background" : "border-border text-cream hover:border-copper hover:text-copper"
                    }`}
                  >
                    {t.label}
                  </Link>
                );
              })}
            </div>

            <div className="mt-8">
              {shown.length > 0 ? (
                <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3 lg:gap-7">
                  {shown.map((o, i) => (
                    <OfferCard key={o.id} offer={o} index={i} />
                  ))}
                </div>
              ) : (
                <EmptyState title="Nothing in this group">
                  <p>There is no offer of this kind right now.</p>
                  <Link to="/offers" resetScroll={false} className="btn mt-6">
                    See all offers
                  </Link>
                </EmptyState>
              )}
            </div>

            {shownProducts.length > 0 ? (
              <div className="mt-[clamp(3rem,6vw,5rem)]">
                <h2 className="text-center font-sans text-[clamp(0.95rem,0.8rem+0.9vw,1.5rem)] font-light uppercase tracking-[0.38em] text-copper" data-reveal>
                  On offer now
                </h2>
                <div className="mt-6">
                  <ProductGrid>
                    {shownProducts.map((d, i) => (
                      <ProductCard key={d.product.id} product={d.product} index={i} />
                    ))}
                  </ProductGrid>
                </div>
              </div>
            ) : null}
          </>
        )}
      </section>
    </>
  );
}
