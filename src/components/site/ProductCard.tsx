import { Link } from "@tanstack/react-router";
import type { CSSProperties } from "react";
import { useStore } from "@/hooks/use-store";
import { cheapestSize, discountLabel, formatTaka, type Product } from "@/lib/pricing";
import { ProductPic } from "./Pic";
import { BrandLinks } from "./BrandLinks";
import { GenderTag } from "./GenderTag";

/** What a card shows for a perfume: its smallest decant. size is null when no sizes are set yet. */
export function useCardPrice(product: Product) {
  const { saleOf } = useStore();
  const size = cheapestSize(product);
  const base = size?.price ?? 0;
  const sale = size ? saleOf(product, size) : null;
  return { size, base, sale, isFrom: product.sizes.length > 1 };
}

export function PriceTag({ base, sale, isFrom, className = "" }: { base: number; sale: number | null; isFrom?: boolean; className?: string }) {
  return (
    <p className={`price flex flex-wrap items-baseline gap-x-2 ${className}`}>
      {isFrom ? <span className="text-xs font-normal text-muted-foreground">From</span> : null}
      {sale !== null ? (
        <>
          <span className="text-cream">{formatTaka(sale)}</span>
          <s className="text-[0.8em] text-muted-foreground" aria-label={`Was ${formatTaka(base)}`}>
            {formatTaka(base)}
          </s>
        </>
      ) : (
        <span className="text-cream">{formatTaka(base)}</span>
      )}
    </p>
  );
}

export function DiscountBadge({ label, className = "" }: { label: string; className?: string }) {
  return (
    <span data-testid="discount-badge" className={`gold-fill inline-flex items-center px-2.5 py-1.5 font-price text-[0.8rem] font-medium leading-none tracking-[0.04em] shadow-[0_8px_18px_-8px_rgba(0,0,0,0.8)] ${className}`}>
      {label}
    </span>
  );
}

export function ProductCard({ product, index = 0 }: { product: Product; index?: number }) {
  const { size, base, sale, isFrom } = useCardPrice(product);
  const soldOut = size !== null && product.sizes.every((s) => s.stock <= 0);

  return (
    <article
      data-reveal
      style={{ "--d": `${(index % 4) * 0.1}s` } as CSSProperties}
      className="shine frame-draw group flex min-w-0 flex-col border border-border bg-card"
    >
      <Link to="/product/$slug" params={{ slug: product.slug }} className="relative block aspect-[4/5] overflow-hidden bg-linear-to-b from-secondary to-background">
        <ProductPic
          product={product}
          sizes="(max-width: 640px) 46vw, (max-width: 1024px) 30vw, 22vw"
          className="absolute inset-0 size-full object-contain p-[12%] transition-transform duration-700 ease-(--ease-out) group-hover:scale-108 group-active:scale-108"
        />
        {sale ? <DiscountBadge label={discountLabel(sale.offer)} className="absolute left-2 top-2 z-[5]" /> : null}
        {soldOut ? <span className="absolute right-2 top-2 z-[5] bg-background/80 px-2 py-1 text-[0.65rem] uppercase tracking-widest text-muted-foreground">Out of stock</span> : null}
      </Link>
      <div className="flex min-w-0 flex-1 flex-col p-3 sm:p-4">
        <p className="truncate text-[0.68rem] uppercase tracking-[0.2em] text-copper"><BrandLinks product={product} /></p>
        <h3 className="mt-1 text-[clamp(1.05rem,0.9rem+0.6vw,1.4rem)] leading-tight text-cream">
          <Link to="/product/$slug" params={{ slug: product.slug }}>
            {product.name}
          </Link>
        </h3>
        <p className="mt-1 line-clamp-1 text-xs text-muted-foreground">{product.notes}</p>
        <GenderTag gender={product.gender} className="mt-2" />
        {size ? <PriceTag base={base} sale={sale?.price ?? null} isFrom={isFrom} className="mt-2 text-base" /> : <p className="mt-2 text-xs uppercase tracking-[0.16em] text-muted-foreground">Sizes coming soon</p>}
        <div className="mt-auto pt-3">
          <Link to="/product/$slug" params={{ slug: product.slug }} className="btn-ghost w-full px-2 text-[0.7rem]">
            {size ? "Choose size" : "View details"}
          </Link>
        </div>
      </div>
    </article>
  );
}
