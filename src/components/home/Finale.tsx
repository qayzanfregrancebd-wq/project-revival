import { useContent, ContentLink } from "@/hooks/use-website-content";
import { useRef } from "react";
import { Pic } from "@/components/site/Pic";
import { EASE, gsap, MQ, touchScrub, useGsap } from "@/lib/motion";



/** Full-screen moment. All screens: held while the bottle grows on scroll, then the line appears word by word. */
export function Finale() {
  const c = useContent("finale");
  const WORDS = c("heading").split(/\s+/);
  const root = useRef<HTMLElement>(null);
  useGsap(root, (mm) => {
    mm.add(MQ.desktop, () => {
      const tl = gsap.timeline({ scrollTrigger: { trigger: root.current, start: "top top", end: "+=120%", pin: true, scrub: 0.6, anticipatePin: 1 } });
      tl.fromTo("[data-finale-bottle]", { scale: 0.55 }, { scale: 1.12, ease: "none", duration: 1 }, 0)
        .fromTo("[data-glow]", { opacity: 0.35, scale: 0.7 }, { opacity: 1, scale: 1.2, ease: "none", duration: 1 }, 0)
        // The line only drifts into place: it is readable from the moment the section is on screen.
        .fromTo("[data-finale-word]", { y: 26 }, { y: 0, stagger: 0.07, duration: 0.25, ease: EASE }, 0.15);
    });
    // Phones and tablets: the same sequence, with a shorter hold and gentler scaling. Turning the screen rebuilds it.
    mm.add({ lite: MQ.lite, portrait: "(orientation: portrait)" }, (ctx) => {
      if (!ctx.conditions?.["lite"] || !root.current) return;
      const tl = gsap.timeline({ scrollTrigger: touchScrub(root.current) });
      tl.fromTo("[data-finale-bottle]", { scale: 0.6 }, { scale: 1.08, ease: "none", duration: 1, force3D: true }, 0)
        .fromTo("[data-glow]", { opacity: 0.35, scale: 0.75 }, { opacity: 1, scale: 1.1, ease: "none", duration: 1 }, 0)
        .fromTo("[data-finale-word]", { y: 20 }, { y: 0, stagger: 0.07, duration: 0.25, ease: EASE }, 0.15);
    });
  });

  return (
    <section ref={root} aria-label="An experience beyond the senses" className="relative isolate flex min-h-[max(100svh,36rem)] flex-col items-center justify-center overflow-hidden py-16">
      <div data-glow className="absolute left-1/2 top-1/2 -z-10 size-[min(120vw,60rem)] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,var(--rouge),transparent)] opacity-80" />
      <div data-finale-bottle>
        <Pic name={c("bottle")} alt="Bois Rouge bottle" sizes="(max-width: 1024px) 50vw, 24vw" className="h-[clamp(13rem,40svh,26rem)] w-auto object-contain drop-shadow-[0_30px_60px_rgba(0,0,0,0.7)]" />
      </div>
      <h2 aria-label={WORDS.join(" ")} className="wrap mt-8 flex flex-wrap justify-center gap-x-[0.3em] text-center text-[clamp(2rem,1.2rem+3.6vw,5rem)] italic text-cream">
        {WORDS.map((w) => (
          <span key={`${w}-${WORDS.indexOf(w)}`} data-finale-word aria-hidden="true" className="inline-block">
            {w}
          </span>
        ))}
      </h2>
    </section>
  );
}
