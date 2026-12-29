import { useState, type FormEvent } from "react";
import { useCart } from "@/hooks/use-cart";
import { formatTaka, type CartTotals } from "@/lib/pricing";

export function CouponBox({ totals }: { totals: CartTotals }) {
  const { coupon, setCoupon } = useCart();
  const [value, setValue] = useState(coupon);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    setCoupon(value);
  };
  return (
    <div>
      <form onSubmit={submit} className="flex gap-2">
        <label htmlFor="coupon" className="sr-only">
          Coupon code
        </label>
        <input id="coupon" value={value} onChange={(e) => setValue(e.target.value.toUpperCase())} maxLength={40} autoCapitalize="characters" autoComplete="off" placeholder="Coupon code" className="field min-w-0 flex-1" />
        <button type="submit" className="btn-ghost shrink-0 px-4">
          Apply
        </button>
      </form>
      {coupon ? (
        <p role="status" className={`mt-2 text-xs ${totals.couponError ? "text-destructive" : "text-copper"}`}>
          {totals.couponError ?? `Code ${coupon} applied.`}{" "}
          <button
            type="button"
            className="underline"
            onClick={() => {
              setCoupon("");
              setValue("");
            }}
          >
            Remove
          </button>
        </p>
      ) : null}
    </div>
  );
}

export function TotalsList({ totals, showDelivery }: { totals: CartTotals; showDelivery: boolean }) {
  const row = "flex items-baseline justify-between gap-4";
  return (
    <dl className="grid gap-2 text-sm" data-testid="totals">
      <div className={row}>
        <dt className="text-muted-foreground">Subtotal</dt>
        <dd className="price text-cream">{formatTaka(totals.originalSubtotal)}</dd>
      </div>
      {totals.discountTotal > 0 ? (
        <div className={row}>
          <dt className="text-copper">Offers</dt>
          <dd className="price text-copper" data-testid="discount-total">
            - {formatTaka(totals.discountTotal)}
          </dd>
        </div>
      ) : null}
      {totals.appliedOffers.length > 0 ? <dd className="text-xs text-muted-foreground">{totals.appliedOffers.join(" · ")}</dd> : null}
      <div className={row}>
        <dt className="text-muted-foreground">Delivery</dt>
        <dd className="price text-cream">{!showDelivery ? "At checkout" : totals.freeDelivery ? "Free" : formatTaka(totals.deliveryCharge)}</dd>
      </div>
      <div className={`${row} mt-2 border-t border-border pt-3`}>
        <dt className="text-cream">{showDelivery ? "Total" : "Total before delivery"}</dt>
        <dd className="price text-2xl text-copper" data-testid="grand-total">
          {formatTaka(showDelivery ? totals.total : totals.total - totals.deliveryCharge)}
        </dd>
      </div>
    </dl>
  );
}
