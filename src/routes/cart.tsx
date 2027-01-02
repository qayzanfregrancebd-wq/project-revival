import { createFileRoute, Link } from "@tanstack/react-router";
import { Minus, Plus, X } from "lucide-react";
import { CouponBox, TotalsList } from "@/components/site/BagSummary";
import { EmptyState, PageHeader } from "@/components/site/PageHeader";
import { ProductPic } from "@/components/site/Pic";
import { useCart } from "@/hooks/use-cart";
import { useCartTotals } from "@/hooks/use-cart-totals";
import { bagMl, formatTaka, sizeLabel } from "@/lib/pricing";

export const Route = createFileRoute("/cart")({
  head: () => ({ meta: [{ title: "Your Bag | Qayzan Fragrance" }, { name: "description", content: "Review the perfumes in your bag." }, { name: "robots", content: "noindex" }] }),
  component: CartPage,
});

function CartPage() {
  const { items, setQty, remove, ready } = useCart();
  const totals = useCartTotals("inside");
  const qtyBtn = "grid size-11 place-items-center text-cream hover:text-copper";

  return (
    <>
      <PageHeader eyebrow="Cash on Delivery" title="Your Bag" />
      <section className="wrap py-[clamp(2rem,4vw,4rem)]">
        {!ready ? (
          <p className="text-center text-sm text-muted-foreground">Loading your bag…</p>
        ) : totals.lines.length === 0 ? (
          <EmptyState title="Your bag is empty">
            <p>Find a scent you love and it will show up here.</p>
            <Link to="/shop" className="btn mt-6">
              Shop perfumes
            </Link>
          </EmptyState>
        ) : (
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-14">
            <ul className="grid content-start">
              {totals.lines.map((l) => (
                <li key={l.key} data-testid="bag-line" className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-4 border-b border-border py-4 sm:grid-cols-[6rem_minmax(0,1fr)]">
                  <Link to="/product/$slug" params={{ slug: l.product.slug }} className="relative aspect-[4/5] border border-border bg-card">
                    <ProductPic product={l.product} sizes="96px" className="absolute inset-0 size-full object-contain p-2" />
                  </Link>
                  <div className="grid min-w-0 gap-2">
                    <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
                      <div className="min-w-0">
                        <h2 className="truncate font-display text-2xl text-cream">{l.product.name}</h2>
                        <p className="text-xs text-muted-foreground">{sizeLabel(l.size.ml, l.size.multiplier)} decant</p>
                        {l.offerTitle ? <p className="mt-1 text-xs text-copper">{l.offerTitle}</p> : null}
                      </div>
                      <button type="button" aria-label={`Remove ${l.product.name}`} onClick={() => remove(l.key)} className="-mr-2 -mt-2 grid size-11 place-items-center text-muted-foreground hover:text-copper">
                        <X className="size-4" />
                      </button>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center border border-border" role="group" aria-label={`Quantity of ${l.product.name}`}>
                        <button type="button" aria-label="Decrease quantity" onClick={() => setQty(l.key, l.qty - 1)} className={qtyBtn}>
                          <Minus className="size-4" />
                        </button>
                        <span className="w-8 text-center tabular-nums">{l.qty}</span>
                        <button type="button" aria-label="Increase quantity" onClick={() => setQty(l.key, l.qty + 1)} className={qtyBtn}>
                          <Plus className="size-4" />
                        </button>
                      </div>
                      <p className="price text-right text-base">
                        {l.unitPrice < l.originalPrice ? <s className="mr-2 text-xs text-muted-foreground">{formatTaka(l.originalPrice * l.qty)}</s> : null}
                        <span className="text-cream">{formatTaka(l.lineTotal)}</span>
                      </p>
                    </div>
                    {bagMl(items, l.product) > l.product.sellableMl ? <p className="text-xs text-destructive">Only {l.product.sellableMl}ml of this perfume is available. Lower the quantity or choose a smaller size.</p> : null}
                  </div>
                </li>
              ))}
            </ul>

            <aside className="grid content-start gap-5 border border-border bg-card p-5 lg:sticky lg:top-24 lg:self-start">
              <h2 className="eyebrow">Summary</h2>
              <CouponBox totals={totals} />
              <TotalsList totals={totals} showDelivery={false} />
              <Link to="/checkout" className="btn w-full">
                Checkout
              </Link>
              <Link to="/shop" className="link-arrow justify-self-center">
                Continue shopping
              </Link>
            </aside>
          </div>
        )}
      </section>
    </>
  );
}
