import { createFileRoute } from "@tanstack/react-router";
import { HomeContent } from "@/components/home/HomeContent";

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
  return <HomeContent />;
}
