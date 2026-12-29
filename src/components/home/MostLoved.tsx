import { Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Pic, ProductPic } from "@/components/site/Pic";
import { DiscountBadge, PriceTag, useCardPrice } from "@/components/site/ProductCard";
import { useStore } from "@/hooks/use-store";
import { discountLabel, type Product } from "@/lib/pricing";
import { SectionTitle } from "./Collections";

function LovedCard({ product, active, onPick }: { product: Product; active: boolean; onPick: () => void }) {
  const { size, base, sale } = useCardPrice(product);
  return (
    <li
      data-card
      data-active={active}
      onClick={onPick}
      className={`group relative w-[72vw] max-w-[22rem] shrink-0 snap-center overflow-hidden border border-border transition-[transform,opacity] duration-700 ease-(--ease-out) sm:w-[42vw] lg:w-[26vw] ${
        active ? "scale-100 opacity-100" : "scale-[0.88] opacity-75 hover:scale-100 hover:opacity-100"
      }`}
    >
      {/* Wood-and-smoke scene crossfades in behind the active or hovered card. */}
      <div className={`absolute inset-0 transition-opacity duration-700 group-hover:opacity-100 ${active ? "opacity-100" : "opacity-0"}`}>
        <Pic name="scene-wood-smoke" alt="" sizes="(max-width: 640px) 72vw, 26vw" className="size-full object-cover opacity-55" />
        <div className="absolute inset-0 bg-linear-to-t from-background via-background/50 to-background/20" />
      </div>
      <div className="relative flex aspect-[3/4] flex-col p-4 sm:p-5">
        {sale ? <DiscountBadge label={discountLabel(sale.offer)} className="absolute left-3 top-3" /> : null}
        <div className="flex min-h-0 flex-1 items-center justify-center">
          <ProductPic product={product} sizes="(max-width: 640px) 50vw, 18vw" className="h-full max-h-[15rem] w-auto object-contain drop-shadow-[0_20px_30px_rgba(0,0,0,0.55)]" />
        </div>
        <div className="mt-3 min-w-0">
          <h3 className="truncate text-[clamp(1.25rem,1rem+0.9vw,1.75rem)] text-cream">{product.name}</h3>
          <p className="mt-0.5 truncate text-xs text-muted-foreground">{product.notes}</p>
          {size ? <PriceTag base={base} sale={sale?.price ?? null} isFrom className="mt-1.5 text-base" /> : <p className="mt-1.5 text-xs uppercase tracking-[0.16em] text-muted-foreground">Sizes coming soon</p>}
        </div>
        <div className="mt-2 overflow-hidden">
          <div
            className={`flex items-center justify-between gap-2 transition-[transform,opacity] duration-600 ease-(--ease-out) group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:translate-y-0 group-focus-within:opacity-100 ${
              active ? "translate-y-0 opacity-100" : "translate-y-full opacity-0"
            }`}
          >
            <Link to="/product/$slug" params={{ slug: product.slug }} tabIndex={active ? 0 : -1} className="link-arrow text-[0.68rem]">
              View Details <ArrowRight className="size-3.5" />
            </Link>
            {size ? (
              <Link to="/product/$slug" params={{ slug: product.slug }} tabIndex={active ? 0 : -1} className="btn px-3 text-[0.68rem]">
                Choose size
              </Link>
            ) : null}
          </div>
        </div>
      </div>
    </li>
  );
}

/** Centre-focused carousel: native swipe with snap, plus arrows and dots. The card nearest the centre is active. */
export function MostLoved() {
  const { products } = useStore();
  const items = products.filter((p) => p.isFeatured);
  const track = useRef<HTMLUListElement>(null);
  const [active, setActive] = useState(Math.min(1, Math.max(0, items.length - 1)));

  const cards = () => Array.from(track.current?.querySelectorAll<HTMLElement>("[data-card]") ?? []);
  const scrollTo = (i: number, smooth = true) => {
    const el = track.current;
    const card = cards()[i];
    if (!el || !card) return;
    el.scrollTo({ left: card.offsetLeft - (el.clientWidth - card.offsetWidth) / 2, behavior: smooth ? "smooth" : "auto" });
  };

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    scrollTo(active, false);
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const mid = el.scrollLeft + el.clientWidth / 2;
        let best = 0;
        let bestD = Infinity;
        cards().forEach((c, i) => {
          const d = Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid);
          if (d < bestD) {
            bestD = d;
            best = i;
          }
        });
        setActive(best);
      });
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      el.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items.length]);

  if (items.length === 0) return null;
  const arrow = "grid size-11 place-items-center rounded-full border border-copper/50 text-copper transition-colors hover:bg-copper hover:text-background disabled:opacity-30";

  return (
    <section aria-label="Most loved scents" className="overflow-hidden py-[clamp(3.5rem,7vw,7rem)]">
      <div className="wrap">
        <SectionTitle title="Most Loved Scents" />
      </div>
      <div data-reveal className="mx-auto mt-[clamp(1.5rem,3vw,3rem)] max-w-[1720px]">
        <ul
          ref={track}
          data-lenis-prevent-touch
          className="relative flex snap-x snap-mandatory items-center gap-3 overflow-x-auto overscroll-x-contain px-[14vw] py-4 [scrollbar-width:none] sm:gap-5 sm:px-[29vw] lg:px-[37vw] [&::-webkit-scrollbar]:hidden"
        >
          {items.map((p, i) => (
            <LovedCard key={p.id} product={p} active={i === active} onPick={() => (i === active ? undefined : scrollTo(i))} />
          ))}
        </ul>
      </div>
      <div className="wrap mt-5 flex items-center justify-center gap-5">
        <button type="button" aria-label="Previous scent" disabled={active === 0} onClick={() => scrollTo(active - 1)} className={arrow}>
          <ArrowLeft className="size-4" />
        </button>
        <div className="flex items-center">
          {items.map((p, i) => (
            <button key={p.id} type="button" aria-label={`Show ${p.name}`} aria-current={i === active} onClick={() => scrollTo(i)} className="grid size-7 place-items-center">
              <span className={`block h-1.5 rounded-full transition-all duration-500 ${i === active ? "w-5 bg-copper" : "w-1.5 bg-cream/30"}`} />
            </button>
          ))}
        </div>
        <button type="button" aria-label="Next scent" disabled={active === items.length - 1} onClick={() => scrollTo(active + 1)} className={arrow}>
          <ArrowRight className="size-4" />
        </button>
      </div>
    </section>
  );
}
