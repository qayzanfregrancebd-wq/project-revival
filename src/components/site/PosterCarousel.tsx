import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { OfferCard } from "@/components/site/OfferCard";
import type { Offer } from "@/lib/pricing";

/** Every poster in one swipeable row: one on phones, two on tablets, three on desktop. */
export function PosterCarousel({ offers }: { offers: Offer[] }) {
  const track = useRef<HTMLUListElement>(null);
  const [edge, setEdge] = useState({ start: true, end: true });

  const measure = useCallback(() => {
    const el = track.current;
    if (!el) return;
    setEdge({
      start: el.scrollLeft <= 2,
      end: el.scrollLeft >= el.scrollWidth - el.clientWidth - 2,
    });
  }, []);

  // Measured again when posters load or the screen changes width.
  useEffect(() => {
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [measure, offers.length]);

  const move = (direction: 1 | -1) => {
    const el = track.current;
    const card = el?.firstElementChild;
    if (!el || !card) return;
    const gap = parseFloat(getComputedStyle(el).columnGap) || 0;
    el.scrollBy({
      left: direction * (card.getBoundingClientRect().width + gap),
      behavior: "smooth",
    });
  };

  const arrow =
    "grid size-12 place-items-center rounded-full border border-copper/40 text-copper transition-colors hover:bg-copper hover:text-background disabled:pointer-events-none disabled:opacity-30";

  return (
    <div role="region" aria-roledescription="carousel" aria-label="Offers">
      <ul
        ref={track}
        onScroll={measure}
        onLoad={measure}
        className="flex snap-x snap-mandatory items-start gap-5 overflow-x-auto overscroll-x-contain [scrollbar-width:none] lg:gap-7 [&::-webkit-scrollbar]:hidden"
      >
        {offers.map((o) => (
          <li
            key={o.id}
            className="w-full shrink-0 snap-start md:w-[calc((100%-1.25rem)/2)] lg:w-[calc((100%-3.5rem)/3)]"
          >
            <OfferCard offer={o} />
          </li>
        ))}
      </ul>
      {edge.start && edge.end ? null : (
        <div className="mt-6 flex justify-center gap-4">
          <button
            type="button"
            aria-label="Previous offer"
            className={arrow}
            disabled={edge.start}
            onClick={() => move(-1)}
          >
            <ChevronLeft className="size-5" />
          </button>
          <button
            type="button"
            aria-label="Next offer"
            className={arrow}
            disabled={edge.end}
            onClick={() => move(1)}
          >
            <ChevronRight className="size-5" />
          </button>
        </div>
      )}
    </div>
  );
}
