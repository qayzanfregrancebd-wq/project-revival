import { useContent, ContentLink } from "@/hooks/use-website-content";
import { ArrowRight } from "lucide-react";
import { OfferCard } from "@/components/site/OfferCard";
import { useStore } from "@/hooks/use-store";
import { SectionTitle } from "./Collections";

/** Up to three live offers. The whole section disappears when no offer is running. */
export function ExclusiveOffers() {
  const c = useContent("exclusive");
  const { offers } = useStore();
  if (offers.length === 0) return null;
  return (
    <section data-testid="exclusive-offers" className="relative overflow-hidden py-[clamp(3.5rem,7vw,7rem)]">
      <div className="smoke right-[-10%] top-[10%] h-[70%] w-[40%]" />
      <div className="wrap relative">
        <SectionTitle eyebrow={c("eyebrow")} title={c("title")} />
        <p className="mx-auto mt-4 max-w-md text-center text-[0.95rem] text-cream/75" data-reveal>
          {c("description")}
        </p>
        <div className="mt-[clamp(1.75rem,4vw,3.5rem)] grid gap-5 md:grid-cols-2 lg:grid-cols-3 lg:gap-7">
          {[...offers].sort((a, b) => (a.posterOrder ?? 0) - (b.posterOrder ?? 0)).slice(0, 3).map((o, i) => (
            <div key={o.id} className={`grid ${i === 2 ? "md:max-lg:col-span-2 md:max-lg:mx-auto md:max-lg:w-1/2" : ""}`}>
              <OfferCard offer={o} index={i} />
            </div>
          ))}
        </div>
        <div className="mt-10 text-center" data-reveal>
          <ContentLink href={c("link")} className="link-arrow">
            {c("cta")} <ArrowRight className="size-4" />
          </ContentLink>
        </div>
      </div>
    </section>
  );
}
