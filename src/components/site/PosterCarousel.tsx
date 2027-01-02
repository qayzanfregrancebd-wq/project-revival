import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { OfferCard } from "@/components/site/OfferCard";
import type { Offer } from "@/lib/pricing";

// One poster on phones, two on tablets, then the chosen number on desktop.
const DESKTOP: Record<number, string> = {
  2: "lg:w-[calc((100%-1.75rem)/2)]",
  3: "lg:w-[calc((100%-3.5rem)/3)]",
  4: "lg:w-[calc((100%-5.25rem)/4)]",
};

export function PosterCarousel({ offers }: { offers: Offer[] }) {
  return <Carousel label="Offers" items={offers.map((o) => ({ id: o.id, node: <OfferCard offer={o} /> }))} />;
}

/** A horizontal row that swipes, drags with a mouse, and can move by itself. */
export function Carousel({ label, items, perDesktop = 3, arrows = true, autoplaySeconds = 0 }: { label: string; items: { id: string; node: ReactNode }[]; perDesktop?: number; arrows?: boolean; autoplaySeconds?: number }) {
  const track = useRef<HTMLUListElement>(null);
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null);
  const hold = useRef(false);
  const [edge, setEdge] = useState({ start: true, end: true });

  const measure = useCallback(() => {
    const el = track.current;
    if (el) setEdge({ start: el.scrollLeft <= 2, end: el.scrollLeft >= el.scrollWidth - el.clientWidth - 2 });
  }, []);

  const move = useCallback((direction: 1 | -1) => {
    const el = track.current;
    const card = el?.firstElementChild;
    if (!el || !card) return;
    const gap = parseFloat(getComputedStyle(el).columnGap) || 0;
    el.scrollBy({ left: direction * (card.getBoundingClientRect().width + gap), behavior: "smooth" });
  }, []);

  useEffect(() => {
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [measure, items.length, perDesktop]);

  // Autoplay waits while the visitor is on the row, and returns to the start after the end.
  useEffect(() => {
    if (!autoplaySeconds || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => {
      const el = track.current;
      if (!el || hold.current) return;
      if (el.scrollLeft >= el.scrollWidth - el.clientWidth - 2) el.scrollTo({ left: 0, behavior: "smooth" });
      else move(1);
    }, autoplaySeconds * 1000);
    return () => clearInterval(timer);
  }, [autoplaySeconds, move]);

  // Touch scrolls natively; only a mouse needs dragging.
  const down = (e: PointerEvent) => {
    hold.current = true;
    if (e.pointerType === "mouse" && e.button === 0 && track.current) drag.current = { x: e.clientX, left: track.current.scrollLeft, moved: false };
  };
  const drift = (e: PointerEvent) => {
    const d = drag.current;
    const el = track.current;
    if (!d || !el) return;
    if (!d.moved && Math.abs(e.clientX - d.x) < 6) return;
    d.moved = true;
    el.style.scrollSnapType = "none";
    el.scrollLeft = d.left - (e.clientX - d.x);
  };
  const up = () => {
    const el = track.current;
    if (el && drag.current?.moved) el.style.scrollSnapType = "";
    // Kept until the click that follows a drag has been cancelled.
    setTimeout(() => (drag.current = null));
  };

  const arrow = "grid size-12 place-items-center rounded-full border border-copper/40 text-copper transition-colors hover:bg-copper hover:text-background disabled:pointer-events-none disabled:opacity-30";

  return (
    <div role="region" aria-roledescription="carousel" aria-label={label} onPointerEnter={() => (hold.current = true)} onPointerLeave={() => { hold.current = false; up(); }}>
      <ul
        ref={track}
        onScroll={measure}
        onLoad={measure}
        onPointerDown={down}
        onPointerMove={drift}
        onPointerUp={(e) => { if (e.pointerType !== "mouse") hold.current = false; up(); }}
        onPointerCancel={() => { hold.current = false; }}
        onDragStart={(e) => e.preventDefault()}
        onClickCapture={(e) => {
          if (drag.current?.moved) {
            e.preventDefault();
            e.stopPropagation();
          }
        }}
        className="flex snap-x snap-mandatory select-none items-start gap-5 overflow-x-auto overscroll-x-contain [scrollbar-width:none] lg:gap-7 [&::-webkit-scrollbar]:hidden"
      >
        {items.map((i) => (
          <li key={i.id} className={`w-full shrink-0 snap-start md:w-[calc((100%-1.25rem)/2)] ${DESKTOP[perDesktop] ?? DESKTOP[3]}`}>
            {i.node}
          </li>
        ))}
      </ul>
      {!arrows || (edge.start && edge.end) ? null : (
        <div className="mt-6 flex justify-center gap-4">
          <button type="button" aria-label="Previous" className={arrow} disabled={edge.start} onClick={() => move(-1)}>
            <ChevronLeft className="size-5" />
          </button>
          <button type="button" aria-label="Next" className={arrow} disabled={edge.end} onClick={() => move(1)}>
            <ChevronRight className="size-5" />
          </button>
        </div>
      )}
    </div>
  );
}
