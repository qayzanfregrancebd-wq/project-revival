import { useContent, ContentLink } from "@/hooks/use-website-content";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Pic, ProductPic } from "@/components/site/Pic";
import { GenderTag } from "@/components/site/GenderTag";
import { DiscountBadge, PriceTag, useCardPrice } from "@/components/site/ProductCard";
import { useSlider } from "@/hooks/use-slider";
import { useStore } from "@/hooks/use-store";
import { discountLabel, type Product } from "@/lib/pricing";
import { SectionTitle } from "./Collections";

function LovedCard({ product, active, onPick }: { product: Product; active: boolean; onPick: () => void }) {
  const c = useContent("loved");
  const { size, base, sale } = useCardPrice(product);
  return (
    <li
      data-card
      data-active={active}
      onClick={onPick}
      className={`group relative w-[72vw] max-w-[22rem] shrink-0 overflow-hidden border border-border transition-[scale,opacity] duration-450 ease-[cubic-bezier(0.65,0,0.35,1)] motion-reduce:transition-none sm:w-[42vw] lg:w-[26vw] ${
        active ? "scale-100 opacity-100" : "scale-[0.88] opacity-75 hover:scale-100 hover:opacity-100"
      }`}
    >
      {/* Wood-and-smoke scene crossfades in behind the active or hovered card. */}
      <div className={`absolute inset-0 transition-opacity duration-450 ease-[cubic-bezier(0.65,0,0.35,1)] motion-reduce:transition-none group-hover:opacity-100 ${active ? "opacity-100" : "opacity-0"}`}>
        <Pic name={c("background")} alt="" sizes="(max-width: 640px) 72vw, 26vw" className="size-full object-cover opacity-55" />
        <div className="absolute inset-0 bg-linear-to-t from-background via-background/50 to-background/20" />
      </div>
      <div className="relative flex aspect-[3/4] flex-col p-4 sm:p-5">
        {sale ? <DiscountBadge label={discountLabel(sale.offer)} className="absolute left-3 top-3" /> : null}
        <div className={`flex min-h-0 flex-1 items-center justify-center transition-[translate,scale] duration-450 ease-[cubic-bezier(0.65,0,0.35,1)] motion-reduce:transition-none ${active ? "translate-y-0 scale-100" : "translate-y-1 scale-95"}`}>
          <ProductPic product={product} sizes="(max-width: 640px) 50vw, 18vw" className="h-full max-h-[15rem] w-auto object-contain drop-shadow-[0_20px_30px_rgba(0,0,0,0.55)]" />
        </div>
        <div className={`mt-3 min-w-0 transition-[translate,opacity] duration-450 ease-[cubic-bezier(0.65,0,0.35,1)] motion-reduce:transition-none ${active ? "translate-y-0 opacity-100" : "translate-y-1 opacity-70"}`}>
          <h3 className="truncate text-[clamp(1.25rem,1rem+0.9vw,1.75rem)] text-cream">{product.name}</h3>
          <p className="mt-0.5 truncate text-xs text-muted-foreground">{product.notes}</p>
          <GenderTag gender={product.gender} className="mt-1.5" />
          {size ? <PriceTag base={base} sale={sale?.price ?? null} isFrom className="mt-1.5 text-base" /> : <p className="mt-1.5 text-xs uppercase tracking-[0.16em] text-muted-foreground">Sizes coming soon</p>}
        </div>
        <div className="mt-2 overflow-hidden">
          <div
            className={`flex items-center justify-between gap-2 transition-[translate,opacity] duration-450 ease-[cubic-bezier(0.65,0,0.35,1)] motion-reduce:transition-none group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:translate-y-0 group-focus-within:opacity-100 ${
              active ? "translate-y-0 opacity-100" : "translate-y-full opacity-0"
            }`}
          >
            <Link to="/product/$slug" params={{ slug: product.slug }} tabIndex={active ? 0 : -1} className="link-arrow text-[0.68rem]">
              {c("details")} <ArrowRight className="size-3.5" />
            </Link>
            {size ? (
              <Link to="/product/$slug" params={{ slug: product.slug }} tabIndex={active ? 0 : -1} className="btn px-3 text-[0.68rem]">
                {c("choose")}
              </Link>
            ) : null}
          </div>
        </div>
      </div>
    </li>
  );
}

/** Centre-focused carousel: swipe or drag, plus arrows and dots. See useSlider for the motion. */
export function MostLoved() {
  const c = useContent("loved");
  const { products } = useStore();
  const selected = c("products");
  const items = selected ? selected.split(",").flatMap(id => { const p=products.find(p=>p.id===id); return p ? [p] : []; }) : products.filter((p) => p.isFeatured);
  const { active, goTo, track, viewport, handlers } = useSlider(items.length, Math.min(1, Math.max(0, items.length - 1)));

  if (items.length === 0) return null;
  const arrow = "grid size-11 place-items-center rounded-full border border-copper/50 text-copper transition-colors hover:bg-copper hover:text-background disabled:opacity-30";

  return (
    <section aria-label="Most loved scents" className="overflow-hidden py-[clamp(3.5rem,7vw,7rem)]">
      <div className="wrap">
        <SectionTitle title={c("title")} />
        {c("description") ? <p className="mt-4 text-center text-muted-foreground">{c("description")}</p> : null}
      </div>
      <div data-reveal className="mx-auto mt-[clamp(1.5rem,3vw,3rem)] max-w-[1720px]">
        {/* pan-y leaves up and down swipes to the page; clip (unlike hidden) can never be scrolled by keyboard focus. */}
        <div ref={viewport} {...handlers} data-testid="loved-viewport" className="touch-pan-y select-none overflow-x-clip py-4">
          <ul ref={track} className="relative flex items-center gap-3 px-[14vw] will-change-transform sm:gap-5 sm:px-[29vw] lg:px-[37vw]">
          {items.map((p, i) => (
            <LovedCard key={p.id} product={p} active={i === active} onPick={() => (i === active ? undefined : goTo(i))} />
          ))}
          </ul>
        </div>
      </div>
      <div className="wrap mt-5 flex items-center justify-center gap-5">
        <button type="button" aria-label="Previous scent" disabled={active === 0} onClick={() => goTo(active - 1)} className={arrow}>
          <ArrowLeft className="size-4" />
        </button>
        <div className="flex items-center">
          {items.map((p, i) => (
            <button key={p.id} type="button" aria-label={`Show ${p.name}`} aria-current={i === active} onClick={() => goTo(i)} className="grid size-7 place-items-center">
              <span className={`block h-1.5 rounded-full transition-[width,background-color] duration-450 ease-[cubic-bezier(0.65,0,0.35,1)] motion-reduce:transition-none ${i === active ? "w-5 bg-copper" : "w-1.5 bg-cream/30"}`} />
            </button>
          ))}
        </div>
        <button type="button" aria-label="Next scent" disabled={active === items.length - 1} onClick={() => goTo(active + 1)} className={arrow}>
          <ArrowRight className="size-4" />
        </button>
      </div>
    </section>
  );
}
