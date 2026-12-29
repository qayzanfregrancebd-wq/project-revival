import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import type { CSSProperties } from "react";
import { meta, PageHeader } from "@/components/site/PageHeader";
import { Pic } from "@/components/site/Pic";

export const Route = createFileRoute("/our-story")({
  head: () => ({ meta: meta("Our Story | Qayzan Fragrance", "Your identity, your fragrance. The idea behind Qayzan Fragrance, a perfume store in Bangladesh.") }),
  component: StoryPage,
});

const POINTS = [
  { t: "Your identity", d: "A fragrance is more than a scent. It's an expression of who you are." },
  { t: "Try before you commit", d: "Every perfume is available as a decant, from 3ml to 30ml, so you can live with it first." },
  { t: "Made to stay", d: "We choose scents that linger, inspire and define you." },
];

function StoryPage() {
  return (
    <>
      <PageHeader eyebrow="Your Identity. Your Fragrance." title="Our Story">
        <p>More than a fragrance. It's a lifestyle.</p>
      </PageHeader>
      <section className="wrap grid items-center gap-10 py-[clamp(3rem,6vw,6rem)] md:grid-cols-2 lg:gap-20">
        <div className="mask-reveal aspect-[4/5] border border-border md:aspect-[3/4]">
          <Pic name="scene-wood-smoke" alt="Oud wood and smoke" sizes="(max-width: 768px) 92vw, 45vw" className="size-full object-cover" />
        </div>
        <div>
          <h2 className="text-[clamp(2.2rem,1.5rem+2.6vw,4rem)] text-copper" data-reveal>
            A Fragrance That Stays.
          </h2>
          <p className="mt-5 max-w-prose text-cream/85" data-reveal style={{ "--d": "0.1s" } as CSSProperties}>
            Crafted with the finest ingredients, Qayzan brings you a scent that lingers, inspires, and defines you.
          </p>
          <ul className="mt-8 grid gap-6">
            {POINTS.map((p, i) => (
              <li key={p.t} className="border-l border-copper/50 pl-5" data-reveal style={{ "--d": `${0.2 + i * 0.1}s` } as CSSProperties}>
                <h3 className="text-2xl text-cream">{p.t}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{p.d}</p>
              </li>
            ))}
          </ul>
          <div className="mt-8" data-reveal>
            <Link to="/shop" className="link-arrow">
              Explore Collection <ArrowRight className="size-4" />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
