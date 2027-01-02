import { useContent, ContentLink } from "@/hooks/use-website-content";
import { ArrowRight } from "lucide-react";
import { PosterCarousel } from "@/components/site/PosterCarousel";
import { useStore } from "@/hooks/use-store";
import { SectionTitle } from "./Collections";

/** Every live poster. The whole section disappears when there is none. */
export function ExclusiveOffers() {
  const c = useContent("exclusive");
  const { offers } = useStore();
  const posters = offers
    .filter((o) => o.posterUrl)
    .sort((a, b) => (a.posterOrder ?? 0) - (b.posterOrder ?? 0));
  if (posters.length === 0) return null;
  return (
    <section
      data-testid="exclusive-offers"
      className="relative overflow-hidden py-[clamp(3.5rem,7vw,7rem)]"
    >
      <div className="smoke right-[-10%] top-[10%] h-[70%] w-[40%]" />
      <div className="wrap relative">
        <SectionTitle eyebrow={c("eyebrow")} title={c("title")} />
        <p className="mx-auto mt-4 max-w-md text-center text-[0.95rem] text-cream/75" data-reveal>
          {c("description")}
        </p>
        <div className="mt-[clamp(1.75rem,4vw,3.5rem)]">
          <PosterCarousel offers={posters} />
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
