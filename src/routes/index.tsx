import { createFileRoute } from "@tanstack/react-router";
import { BoisRouge } from "@/components/home/BoisRouge";
import { Collections } from "@/components/home/Collections";
import { ExclusiveOffers } from "@/components/home/ExclusiveOffers";
import { Finale } from "@/components/home/Finale";
import { Hero } from "@/components/home/Hero";
import { Lifestyle } from "@/components/home/Lifestyle";
import { Marquee } from "@/components/home/Marquee";
import { MostLoved } from "@/components/home/MostLoved";
import { ShopByScent } from "@/components/home/ShopByScent";
import { Stays } from "@/components/home/Stays";

// The home route ships no og:image, so serve-time hosting can inject the project's social preview.
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Qayzan Fragrance | Discover Your Signature" },
      { name: "description", content: "Designer, niche and Middle Eastern perfumes, plus decants from 3ml to 30ml. Cash on Delivery across Bangladesh." },
      { property: "og:title", content: "Qayzan Fragrance | Discover Your Signature" },
      { property: "og:description", content: "Designer, niche and Middle Eastern perfumes, plus decants from 3ml to 30ml. Cash on Delivery across Bangladesh." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <>
      <Hero />
      <Marquee />
      <Lifestyle />
      <Collections />
      <MostLoved />
      <ExclusiveOffers />
      <BoisRouge />
      <ShopByScent />
      <Stays />
      <Finale />
    </>
  );
}
