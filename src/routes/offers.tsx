import { createFileRoute, Link } from "@tanstack/react-router";
import { EmptyState, meta, PageHeader } from "@/components/site/PageHeader";
import { OfferCard } from "@/components/site/OfferCard";
import { useStore } from "@/hooks/use-store";

export const Route = createFileRoute("/offers")({
  head: () => ({
    meta: meta(
      "Offers | Qayzan Fragrance",
      "Current perfume offers at Qayzan Fragrance: discounts, combos, decant deals and free delivery.",
    ),
  }),
  component: OffersPage,
});

/** A gallery of the posters and nothing else: two across on phones and tablets, three on desktop. */
function OffersPage() {
  const { offers } = useStore();
  const posters = offers
    .filter((o) => o.posterUrl)
    .sort((a, b) => (a.posterOrder ?? 0) - (b.posterOrder ?? 0));

  return (
    <>
      <PageHeader eyebrow="Limited time" title="Exclusive Offers" />
      <section className="wrap py-[clamp(2rem,4vw,4rem)]">
        {posters.length === 0 ? (
          <EmptyState title="No offers right now">
            <p>
              We don't have a running offer at the moment. Check back soon, or explore the full
              collection.
            </p>
            <Link to="/shop" className="btn mt-6">
              Shop perfumes
            </Link>
          </EmptyState>
        ) : (
          <div className="grid grid-cols-2 items-start gap-3 md:gap-5 lg:grid-cols-3 lg:gap-7">
            {posters.map((o) => (
              <OfferCard key={o.id} offer={o} />
            ))}
          </div>
        )}
      </section>
    </>
  );
}
