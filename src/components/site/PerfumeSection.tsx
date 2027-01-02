import { useQuery } from "@tanstack/react-query";
import { Link, useRouter } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { followInApp } from "@/lib/link";
import { getPerfumeSection, type PerfumePoster, type PerfumeSettings } from "@/lib/perfume-section";
import { Carousel } from "./PosterCarousel";

export const usePerfumeSection = () => useQuery({ queryKey: ["perfume-section"], queryFn: () => getPerfumeSection(), staleTime: 0 });

export function Poster({ poster }: { poster: PerfumePoster }) {
  const router = useRouter();
  const image = <img src={poster.image_url} alt={poster.name} className="h-auto w-full rounded-2xl" />;
  if (!poster.link_url) return image;
  return (
    <a href={poster.link_url} className="block rounded-2xl" onClick={(e) => followInApp(e, (path) => router.history.push(path))}>
      {image}
    </a>
  );
}

export function PerfumeHeading({ s }: { s: PerfumeSettings }) {
  return (
    <div className="mb-8 text-center">
      {s.eyebrow ? <p className="text-xs uppercase tracking-[0.38em] text-copper">{s.eyebrow}</p> : null}
      <h2 className="mt-2 font-sans text-[clamp(1.1rem,0.9rem+1.2vw,1.75rem)] font-light uppercase tracking-[0.3em] text-copper">{s.heading}</h2>
      {s.subtitle ? <p className="mt-3 font-display text-2xl text-cream">{s.subtitle}</p> : null}
      {s.description ? <p className="mx-auto mt-3 max-w-md whitespace-pre-line text-sm text-cream/75">{s.description}</p> : null}
    </div>
  );
}

export function PerfumeView({ settings: s, posters }: { settings: PerfumeSettings; posters: PerfumePoster[] }) {
  return (
    <>
      <PerfumeHeading s={s} />
      <Carousel label="Perfumes" items={posters.map((p) => ({ id: p.id, node: <Poster poster={p} /> }))} perDesktop={s.per_desktop} arrows={s.show_arrows} autoplaySeconds={s.autoplay ? s.autoplay_seconds : 0} />
      {s.show_view_all ? (
        <div className="mt-8 text-center">
          <Link to="/perfumes" className="link-arrow">
            {s.view_all_text} <ArrowRight className="size-4" />
          </Link>
        </div>
      ) : null}
    </>
  );
}

export function PerfumeSection() {
  const { data } = usePerfumeSection();
  // The outer box is always there: this arrives after the page, and a neighbouring
  // section may have been moved by its scroll animation, so nothing can be inserted beside it.
  return (
    <div>
      {data && data.posters.length > 0 ? (
        <section data-testid="perfume-section" className="wrap py-[clamp(3.5rem,7vw,7rem)]">
          <PerfumeView {...data} />
        </section>
      ) : null}
    </div>
  );
}
