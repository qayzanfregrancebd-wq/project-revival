import { createFileRoute, Link, notFound, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { MessageCircle, Minus, Plus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { meta } from "@/components/site/PageHeader";
import { ProductPic } from "@/components/site/Pic";
import { FragranceProfile } from "@/components/site/FragranceProfile";
import { GenderTag } from "@/components/site/GenderTag";
import { DiscountBadge, PriceTag } from "@/components/site/ProductCard";
import { orderItemText, useSiteOrigin, whatsappLink } from "@/components/site/whatsapp";
import { useCart } from "@/hooks/use-cart";
import { useStore } from "@/hooks/use-store";
import { bagMl, discountLabel, formatTaka, MAX_QTY, sizeLabel, unitMl } from "@/lib/pricing";
import { getStorefront } from "@/lib/storefront.functions";
import { BrandLinks } from "@/components/site/BrandLinks";
import { brandsOf } from "@/lib/brands";

export const Route = createFileRoute("/product/$slug")({
  loader: async ({ params }) => {
    const { products } = await getStorefront();
    const product = products.find((p) => p.slug === params.slug);
    if (!product) throw notFound();
    return { name: product.name, brand: brandsOf(product).join(", "), description: product.description };
  },
  head: ({ loaderData }) => ({
    meta: loaderData
      ? meta(`${loaderData.name} by ${loaderData.brand} | Qayzan Fragrance`, `${loaderData.description} Decants from 3ml to 30ml, Cash on Delivery in Bangladesh.`.slice(0, 160))
      : [{ title: "Perfume | Qayzan Fragrance" }, { name: "robots", content: "noindex" }],
  }),
  notFoundComponent: Missing,
  errorComponent: Failed,
  component: ProductPage,
});

function Missing() {
  return (
    <div className="wrap flex min-h-[70svh] flex-col items-center justify-center pt-24 text-center">
      <h1 className="text-5xl text-cream">Perfume not found</h1>
      <p className="mt-3 text-sm text-muted-foreground">It may have been removed from the shop.</p>
      <Link to="/shop" className="btn mt-8">
        Back to shop
      </Link>
    </div>
  );
}

function Failed({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  console.error(error);
  return (
    <div className="wrap flex min-h-[70svh] flex-col items-center justify-center pt-24 text-center">
      <h1 className="text-4xl text-cream">This perfume didn't load</h1>
      <button
        type="button"
        className="btn mt-8"
        onClick={() => {
          void router.invalidate();
          reset();
        }}
      >
        Try again
      </button>
    </div>
  );
}

function ProductPage() {
  const { slug } = Route.useParams();
  const { products, settings, saleOf } = useStore();
  const { add, items } = useCart();
  const origin = useSiteOrigin();
  const product = products.find((p) => p.slug === slug);
  const [choice, setChoice] = useState<string | null>(null);
  const [qty, setQty] = useState(1);
  const [shown, setShown] = useState<string | null>(null);

  if (!product) return <Missing />;

  // Only decants are sold. Defaults to the smallest size; null when no sizes are set yet.
  const size = product.sizes.find((s) => s.id === choice && s.stock > 0) ?? product.sizes.find((s) => s.stock > 0) ?? product.sizes[0] ?? null;
  const sale = size ? saleOf(product, size) : null;
  const price = sale?.price ?? size?.price ?? 0;
  const label = size ? `${product.name} ${sizeLabel(size.ml, size.multiplier)} decant` : product.name;
  const soldOut = !size || size.stock <= 0;
  // How many more of this size fit beside what is already in the bag.
  const room = size ? Math.max(0, Math.floor((product.sellableMl - bagMl(items, product)) / unitMl(size))) : 0;
  const count = Math.max(1, Math.min(qty, room));
  // Shows the main picture unless the visitor picked another one of this perfume.
  const picture = shown && product.images.includes(shown) ? shown : null;
  const addToBag = () => {
    if (!size) return;
    if (room < 1) toast.error("Your bag already holds all the available stock of this perfume.");
    else add(product.id, size.id, label, count);
  };
  const wa = whatsappLink(
    settings.whatsappNumber,
    size
      ? `Hello Qayzan, I'd like to order:\n${orderItemText({ name: product.name, slug: product.slug, ml: size.ml, multiplier: size.multiplier, qty: count, unitPrice: price }, origin)}`
      : `Hello Qayzan, when will ${product.name} decants be available?${origin ? `\n${origin}/product/${encodeURIComponent(product.slug)}` : ""}`,
  );

  return (
    <div className="pb-28 pt-[clamp(5.5rem,8vw,8rem)] lg:pb-[clamp(3rem,6vw,6rem)]">
      <div className="wrap grid gap-8 md:grid-cols-2 lg:gap-16">
        <div className="relative md:sticky md:top-24 md:self-start">
          <div className="relative aspect-square overflow-hidden border border-border bg-linear-to-b from-secondary to-background md:aspect-[4/5]">
            <div className="smoke left-[10%] top-[10%] size-[80%]" />
            <ProductPic product={picture ? { ...product, imageUrl: picture } : product} sizes="(max-width: 768px) 92vw, 45vw" priority className="absolute inset-0 size-full object-contain p-[12%] drop-shadow-[0_30px_40px_rgba(0,0,0,0.6)]" />
            {sale ? <DiscountBadge label={discountLabel(sale.offer)} className="absolute left-3 top-3" /> : null}
          </div>
          {product.images.length > 1 ? (
            <ul className="mt-3 flex gap-2 overflow-x-auto [scrollbar-width:none]" aria-label="More pictures">
              {product.images.map((url, i) => {
                const on = picture ? picture === url : i === 0;
                return (
                  <li key={url} className="shrink-0">
                    <button type="button" aria-label={`Show picture ${i + 1}`} aria-pressed={on} onClick={() => setShown(url)} className={`relative block size-16 border bg-secondary ${on ? "border-copper" : "border-border hover:border-copper/60"}`}>
                      <img src={url} alt="" loading="lazy" className="absolute inset-0 size-full object-contain p-1" />
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : null}
        </div>

        <div className="min-w-0">
          <nav aria-label="Breadcrumb" className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
            <Link to="/shop" className="hover:text-copper">
              Shop
            </Link>{" "}
            / <BrandLinks product={product} />
          </nav>
          <h1 className="mt-3 text-[clamp(2.4rem,1.6rem+3vw,4.5rem)] text-cream">{product.name}</h1>
          <p className="mt-2 text-sm text-muted-foreground">{product.notes}</p>
          <GenderTag gender={product.gender} className="mt-3" />

          {size ? (
            <>
              <PriceTag base={size.price} sale={sale?.price ?? null} className="mt-5 text-[clamp(1.5rem,1.25rem+1vw,2.1rem)]" />
              {sale ? <p className="mt-1 text-xs text-copper">{sale.offer.title}</p> : null}

              <fieldset className="mt-7">
                <legend className="eyebrow">Choose your size</legend>
                <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-3 xl:grid-cols-5">
                  {product.sizes.map((s) => {
                    const on = s.id === size.id;
                    const out = s.stock <= 0;
                    const optSale = saleOf(product, s)?.price ?? null;
                    return (
                      <label
                        key={s.id}
                        className={`relative flex min-h-16 flex-col justify-center border px-3 py-2 text-center transition-colors ${
                          on && !out ? "border-copper bg-copper/10" : "border-border hover:border-copper/60"
                        } ${out ? "cursor-not-allowed opacity-50" : "cursor-pointer"}`}
                      >
                        <input type="radio" name="size" value={s.id} checked={on && !out} disabled={out} onChange={() => setChoice(s.id)} className="sr-only" />
                        <span className="text-sm font-normal text-cream">{sizeLabel(s.ml, s.multiplier)}</span>
                        <span className="price mt-0.5 text-xs text-muted-foreground">
                          {optSale !== null ? (
                            <>
                              <span className="text-copper">{formatTaka(optSale)}</span> <s>{formatTaka(s.price)}</s>
                            </>
                          ) : (
                            formatTaka(s.price)
                          )}
                        </span>
                        {out ? <span className="text-[0.6rem] uppercase tracking-widest text-muted-foreground">Out of stock</span> : null}
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            </>
          ) : (
            <p className="mt-5 border border-dashed border-border p-4 text-sm text-muted-foreground" data-testid="no-sizes">
              Decant sizes for this perfume are coming soon. Message us on WhatsApp to ask about it.
            </p>
          )}

          <div className="mt-6 flex flex-wrap items-center gap-3">
            {size ? (
              <>
                <div className="flex items-center border border-border" role="group" aria-label="Quantity">
                  <button type="button" aria-label="Decrease quantity" onClick={() => setQty(Math.max(1, count - 1))} className="grid size-11 place-items-center text-cream hover:text-copper">
                    <Minus className="size-4" />
                  </button>
                  <span className="w-9 text-center tabular-nums" aria-live="polite">
                    {count}
                  </span>
                  <button type="button" aria-label="Increase quantity" onClick={() => setQty(Math.min(MAX_QTY, Math.max(1, room), count + 1))} className="grid size-11 place-items-center text-cream hover:text-copper">
                    <Plus className="size-4" />
                  </button>
                </div>
                <button type="button" disabled={soldOut} onClick={addToBag} className="btn flex-1 max-lg:hidden">
                  {soldOut ? "Out of stock" : "Add to bag"}
                </button>
              </>
            ) : null}
            <a href={wa} target="_blank" rel="noopener noreferrer" className="btn-ghost flex-1 lg:flex-none">
              <MessageCircle className="size-4" /> {size ? "Order on WhatsApp" : "Ask on WhatsApp"}
            </a>
          </div>

          <div className="mt-8 border-t border-border pt-6">
            <h2 className="eyebrow">About this scent</h2>
            <p className="mt-3 max-w-prose text-cream/85">{product.description}</p>
            <ul className="mt-5 grid gap-1 text-sm text-muted-foreground">
              <li>Scent family: {product.scentFamily}</li>
              <li>Cash on Delivery · Inside Dhaka {formatTaka(settings.deliveryInside)} · Outside Dhaka {formatTaka(settings.deliveryOutside)}</li>
            </ul>
          </div>
        </div>
      </div>

      {product.fragrance ? (
        <div className="wrap mt-[clamp(3rem,6vw,5rem)]">
          <FragranceProfile key={product.id} profile={product.fragrance} />
        </div>
      ) : null}

      {/* Sticky "Add to bag" on phones and tablets. */}
      {size ? (
        <div data-testid="sticky-add" className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden">
          <div className="wrap grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-2.5">
            <div className="min-w-0">
              <p className="truncate text-sm text-cream">{label}</p>
              <PriceTag base={size.price} sale={sale?.price ?? null} className="text-base" />
            </div>
            <button type="button" disabled={soldOut} onClick={addToBag} className="btn shrink-0">
              {soldOut ? "Out of stock" : "Add to bag"}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
