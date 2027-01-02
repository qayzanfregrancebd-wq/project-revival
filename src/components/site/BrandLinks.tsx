import { Link } from "@tanstack/react-router";
import { Fragment } from "react";
import { brandsOf } from "@/lib/brands";

/** Each brand of a perfume, linking to the shop filtered by it. */
export function BrandLinks({ product }: { product: Parameters<typeof brandsOf>[0] }) {
  return (
    <>
      {brandsOf(product).map((b, i) => (
        <Fragment key={b}>
          {i > 0 ? <span aria-hidden> · </span> : null}
          <Link to="/shop" search={{ brand: b }} className="text-copper hover:underline">
            {b}
          </Link>
        </Fragment>
      ))}
    </>
  );
}
