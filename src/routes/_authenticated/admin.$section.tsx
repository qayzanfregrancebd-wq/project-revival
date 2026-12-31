import { ContentAdmin } from "@/components/admin/ContentAdmin";
import { createFileRoute, Link, notFound, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { MediaLibrary } from "@/components/admin/MediaLibrary";
import { PosterAdmin } from "@/components/admin/PosterAdmin";
import { OffersAdmin } from "@/components/admin/OffersAdmin";
import { OrdersAdmin, SettingsAdmin } from "@/components/admin/OrdersAdmin";
import { ComingNext } from "@/components/admin/OverviewAdmin";
import { PromoAdmin } from "@/components/admin/PromoAdmin";
import { ProductsAdmin } from "@/components/admin/ProductsAdmin";
import { sectionOf } from "@/components/admin/sections";

export const Route = createFileRoute("/_authenticated/admin/$section")({
  loader: ({ params }) => {
    const section = sectionOf(params.section);
    if (!section) throw notFound();
    return { label: section.label };
  },
  head: ({ loaderData }) => ({
    meta: [{ title: `${loaderData?.label ?? "Admin"} | Qayzan Admin` }, { name: "description", content: "Manage the Qayzan store." }, { name: "robots", content: "noindex" }],
  }),
  component: SectionPage,
  notFoundComponent: () => (
    <div className="max-w-xl border border-dashed border-border p-8">
      <h2 className="font-display text-3xl text-cream">This section does not exist</h2>
      <Link to="/admin" className="btn mt-5">
        Back to the overview
      </Link>
    </div>
  ),
  errorComponent: SectionError,
});

function SectionError({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  console.error(error);
  return (
    <div role="alert" className="max-w-xl border border-dashed border-border p-8">
      <h2 className="font-display text-3xl text-cream">This section could not be opened</h2>
      <button
        type="button"
        className="btn mt-5"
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

function SectionPage() {
  const { section } = Route.useParams();
  switch (section) {
    case "perfumes":
      return <ProductsAdmin />;
    case "orders":
      return <OrdersAdmin />;
    case "offers":
      return (
        <>
          <PosterAdmin />
          <OffersAdmin />
        </>
      );
    case "popup":
      return <PromoAdmin />;
    case "images":
      return <MediaLibrary />;
    case "settings":
      return <SettingsAdmin />;
    case "inventory":
      return <ComingNext title="Inventory" text="Low-stock alerts, stock change history and archiving are the next part of the upgrade. Until then, stock is set per size in Perfumes." />;
    case "content":
      return <ContentAdmin />;
    case "customers":
      return <ComingNext title="Customers" text="A list of customers from orders and the newsletter is a later part of the upgrade. Until then, customer details are shown on each order." />;
    default:
      return null;
  }
}
