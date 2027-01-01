import * as Dialog from "@radix-ui/react-dialog";
import { Link, useRouter } from "@tanstack/react-router";
import type { CSSProperties, MouseEvent } from "react";
import { toast } from "sonner";
import { useCart } from "@/hooks/use-cart";
import { useStore } from "@/hooks/use-store";
import { discountLabel, formatTaka, type Offer, type OfferType, type Product } from "@/lib/pricing";
import { Countdown } from "./Countdown";
import { Pic, ProductPic } from "./Pic";

export const OFFER_TYPE_LABEL: Record<OfferType, string> = {
  discount: "Discount",
  combo: "Combo",
  decant: "Decant Deal",
  free_delivery: "Free Delivery",
};

/** The perfumes an offer names, for its picture and link. Prices depend on the size, so the card shows none. */
export function offerProducts(offer: Offer, products: Product[]): Product[] {
  if (offer.offerType === "free_delivery") return [];
  return products.filter((p) => offer.productIds.includes(p.id) && p.sizes.length > 0);
}

/** The saving in large type: "15%" over "Off", "৳ 200" over "Off", or "Free" over "Delivery". */
function OfferSeal({ offer }: { offer: Offer }) {
  const free = offer.offerType === "free_delivery";
  const value = free
    ? "Free"
    : offer.discountType === "percentage"
      ? `${offer.discountValue}%`
      : formatTaka(offer.discountValue);
  return (
    <p
      data-testid="discount-badge"
      aria-label={discountLabel(offer)}
      className="gold-fill absolute left-0 top-4 z-[5] flex items-baseline gap-1.5 py-2 pl-4 pr-3.5 shadow-[0_10px_24px_-10px_rgba(0,0,0,0.8)] sm:pl-5"
    >
      <span className="font-price text-[clamp(1.5rem,1.3rem+0.6vw,1.9rem)] font-medium leading-none tabular-nums">
        {value}
      </span>
      <span className="text-[0.66rem] font-medium uppercase tracking-[0.2em]">
        {free ? "Delivery" : "Off"}
      </span>
    </p>
  );
}

function PlainOfferCard({ offer, index = 0 }: { offer: Offer; index?: number }) {
  const { products } = useStore();
  const { setCoupon } = useCart();
  const covered = offerProducts(offer, products).slice(0, 3);
  const only = covered.length === 1 ? covered[0] : undefined;

  return (
    <article
      data-reveal
      data-testid="offer-card"
      style={{ "--d": `${(index % 3) * 0.1}s` } as CSSProperties}
      className="shine frame-draw group flex min-w-0 flex-col border border-border bg-card"
      tabIndex={-1}
    >
      <div className="offer-stage relative aspect-[4/3] overflow-hidden">
        {covered.length > 0 ? (
          <div className="absolute inset-0 flex items-end justify-center gap-[5%] px-[8%] pb-[7%] pt-[17%]">
            {covered.map((p) => (
              <ProductPic
                key={p.id}
                product={p}
                sizes="(max-width: 768px) 44vw, 18vw"
                className="h-full w-auto min-w-0 max-w-[46%] object-contain drop-shadow-[0_18px_22px_rgba(0,0,0,0.6)] transition-transform duration-700 ease-(--ease-out) group-hover:scale-105 group-active:scale-105"
              />
            ))}
          </div>
        ) : (
          <>
            <Pic
              name={offer.offerType === "decant" ? "collection-decants" : "scene-wood-smoke"}
              alt=""
              sizes="(max-width: 768px) 92vw, 30vw"
              className="absolute inset-0 size-full object-cover transition-transform duration-700 ease-(--ease-out) group-hover:scale-105 group-active:scale-105"
            />
            <div className="absolute inset-0 bg-linear-to-b from-background/55 via-transparent to-card" />
          </>
        )}
        <OfferSeal offer={offer} />
        <span className="absolute right-4 top-4 z-[5] bg-background/70 px-2.5 py-1.5 text-[0.64rem] font-normal uppercase leading-none tracking-[0.24em] text-champagne backdrop-blur-sm">
          {OFFER_TYPE_LABEL[offer.offerType]}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <h3 className="text-[clamp(1.5rem,1.25rem+0.9vw,2rem)] leading-[1.1] text-cream">
          {offer.title}
        </h3>
        {offer.description ? (
          <p className="mt-2.5 line-clamp-3 text-[0.92rem] leading-relaxed text-cream/75">
            {offer.description}
          </p>
        ) : null}

        {offer.minOrderAmount > 0 || offer.couponCode ? (
          <dl className="mt-4 grid gap-2.5 border-t border-border pt-4">
            {offer.minOrderAmount > 0 ? (
              <div className="flex items-baseline justify-between gap-4">
                <dt className="text-[0.68rem] uppercase tracking-[0.22em] text-muted-foreground">
                  Minimum order
                </dt>
                <dd className="price text-[0.95rem] text-cream">
                  {formatTaka(offer.minOrderAmount)}
                </dd>
              </div>
            ) : null}
            {offer.couponCode ? (
              <div className="flex items-baseline justify-between gap-4">
                <dt className="text-[0.68rem] uppercase tracking-[0.22em] text-muted-foreground">
                  Code
                </dt>
                <dd className="text-[0.95rem] font-medium tracking-[0.18em] text-champagne">
                  {offer.couponCode}
                </dd>
              </div>
            ) : null}
          </dl>
        ) : null}

        <div className="mt-auto pt-5">
          {offer.endsAt ? (
            <div className="mb-5 border-t border-border pt-4">
              <Countdown endsAt={offer.endsAt} />
            </div>
          ) : null}
          {offer.couponCode ? (
            <button
              type="button"
              className="btn w-full"
              onClick={() => {
                setCoupon(offer.couponCode ?? "");
                toast.success(`Code ${offer.couponCode} will be applied in your bag`);
              }}
            >
              Use this code
            </button>
          ) : only ? (
            <Link to="/product/$slug" params={{ slug: only.slug }} className="btn w-full">
              Choose size
            </Link>
          ) : (
            <Link to="/decants" className="btn w-full">
              Shop decants
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}

/** A ready-made poster, whole and in its own shape. A click follows its link or shows the details. */
function PosterOffer({ offer }: { offer: Offer }) {
  const router = useRouter();
  // Links to this shop (short or full address) change page without a reload. Others load normally, in the same tab.
  const follow = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const url = new URL(e.currentTarget.href);
    if (url.origin !== window.location.origin || url.pathname.startsWith("/api/")) return;
    e.preventDefault();
    router.history.push(url.pathname + url.search + url.hash);
  };
  const picture = (
    <img
      src={offer.posterUrl}
      alt={offer.posterAlt || offer.title}
      className="h-auto w-full rounded-2xl"
    />
  );
  const box = "block w-full self-start rounded-2xl text-left";
  if (offer.linkUrl)
    return (
      <a href={offer.linkUrl} className={box} onClick={follow}>
        {picture}
      </a>
    );
  return (
    <Dialog.Root>
      <Dialog.Trigger className={box}>{picture}</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[200] bg-black/75" />
        <Dialog.Content
          aria-describedby={undefined}
          data-lenis-prevent
          className="fixed left-1/2 top-1/2 z-[201] grid max-h-[85dvh] w-[min(calc(100vw-2rem),28rem)] -translate-x-1/2 -translate-y-1/2 gap-3 overflow-y-auto border border-copper/40 bg-card p-6"
        >
          <Dialog.Title className="font-display text-3xl text-cream">{offer.title}</Dialog.Title>
          {offer.description ? (
            <p className="whitespace-pre-line text-sm text-muted-foreground">{offer.description}</p>
          ) : null}
          {offer.couponCode ? (
            <p className="text-sm text-copper">Code: {offer.couponCode}</p>
          ) : null}
          {offer.endsAt ? (
            <p className="text-xs text-muted-foreground">
              Ends {new Date(offer.endsAt).toLocaleDateString()}
            </p>
          ) : null}
          <Dialog.Close className="btn justify-self-start">Close</Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function OfferCard(props: { offer: Offer; index?: number }) {
  return props.offer.posterUrl ? (
    <PosterOffer offer={props.offer} />
  ) : (
    <PlainOfferCard {...props} />
  );
}
