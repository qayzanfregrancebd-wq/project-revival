import { useContent, ContentLink } from "@/hooks/use-website-content";
import { ArrowRight } from "lucide-react";
import { useRef, type CSSProperties } from "react";
import { Pic } from "@/components/site/Pic";
import { EASE, gsap, MQ, touchScrub, useGsap } from "@/lib/motion";

const PETALS = Array.from({ length: 12 }, (_, i) => ({
  left: `${4 + ((i * 29) % 92)}%`,
  t: `${9 + (i % 4) * 2.2}s`,
  dl: `${(i * 1.3) % 9}s`,
  dx: `${(i % 2 ? -1 : 1) * (40 + ((i * 17) % 80))}px`,
}));

/** Held while the giant text slides and the bottle turns from -12 to 8 degrees, with shorter distances on phones and tablets. */
export function BoisRouge() {
  const c = useContent("rouge");
  const root = useRef<HTMLElement>(null);
  useGsap(root, (mm) => {
    mm.add(MQ.desktop, () => {
      const tl = gsap.timeline({
        scrollTrigger: { trigger: root.current, start: "top top", end: "+=130%", pin: true, scrub: 0.6, anticipatePin: 1 },
      });
      tl.fromTo("[data-giant]", { xPercent: 16 }, { xPercent: -24, ease: "none", duration: 1 }, 0)
        .fromTo("[data-rouge-bottle]", { rotate: -12 }, { rotate: 8, ease: "none", duration: 1 }, 0)
        // The words only drift into place: they are readable from the moment the section is on screen.
        .fromTo("[data-copy] > *", { y: 34 }, { y: 0, stagger: 0.06, duration: 0.3, ease: EASE }, 0.05);
    });
    // Phones and tablets: the same sequence, with shorter distances. Turning the screen rebuilds it.
    mm.add({ lite: MQ.lite, portrait: "(orientation: portrait)" }, (ctx) => {
      if (!ctx.conditions?.["lite"] || !root.current) return;
      const tl = gsap.timeline({ scrollTrigger: touchScrub(root.current) });
      tl.fromTo("[data-giant]", { xPercent: 10 }, { xPercent: -10, ease: "none", duration: 1 }, 0)
        .fromTo("[data-rouge-bottle]", { rotate: -12, y: 24, scale: 0.92 }, { rotate: 8, y: 0, scale: 1, ease: "none", duration: 1, force3D: true }, 0)
        .fromTo("[data-copy] > *", { y: 22 }, { y: 0, stagger: 0.06, duration: 0.3, ease: EASE }, 0.05);
    });
  });

  return (
    <section ref={root} aria-label="Bois Rouge, new arrival" className="relative isolate overflow-hidden bg-rouge-deep py-20 lg:flex lg:h-[max(100svh,44rem)] lg:items-center lg:py-0">
      <Pic name={c("background")} alt="" sizes="100vw" className="absolute inset-0 -z-20 size-full object-cover opacity-80" />
      <div className="absolute inset-0 -z-10 bg-linear-to-b from-background/70 via-transparent to-background/80" />
      <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden="true">
        {PETALS.map((p, i) => (
          <span key={i} className={`petal ${i > 4 ? "max-lg:hidden" : ""}`} style={{ left: p.left, "--t": p.t, "--dl": p.dl, "--dx": p.dx } as CSSProperties} />
        ))}
      </div>
      <p
        data-giant
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-10 -z-10 w-full font-display text-[clamp(5.5rem,27vw,30rem)] font-medium uppercase leading-[0.8] text-rouge max-lg:px-4 lg:top-1/2 lg:w-max lg:-translate-y-1/2 lg:whitespace-nowrap"
      >
        {c("title")}
      </p>
      <div className="wrap grid items-center gap-8 lg:grid-cols-[1fr_auto_1fr] lg:gap-12">
        <div className="max-lg:hidden" />
        <div className="flex justify-center pt-16 lg:pt-0">
          <div data-rouge-bottle style={{ transform: "rotate(-8deg)" }}>
            <Pic name={c("bottle")} alt="Bois Rouge bottle" sizes="(max-width: 1024px) 60vw, 30vw" className="h-[clamp(15rem,44svh,24rem)] w-auto max-w-[70vw] object-contain drop-shadow-[0_30px_50px_rgba(0,0,0,0.65)] lg:h-[min(64svh,40rem)]" />
          </div>
        </div>
        <div data-copy className="text-center lg:text-left">
          <p className="eyebrow text-cream">{c("eyebrow")}</p>
          <h2 className="mt-3 text-[clamp(2.6rem,1.6rem+3.6vw,5rem)] uppercase text-copper">{c("title")}</h2>
          <p className="mt-3 text-[clamp(1rem,0.9rem+0.4vw,1.3rem)] text-cream/90">{c("description")}</p>
          <div className="mt-4">
            <ContentLink href={c("link")} className="link-arrow">
              {c("cta")} <ArrowRight className="size-4" />
            </ContentLink>
          </div>
        </div>
      </div>
    </section>
  );
}
