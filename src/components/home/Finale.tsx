import { useRef } from "react";
import { Pic } from "@/components/site/Pic";
import { EASE, gsap, MQ, useGsap } from "@/lib/motion";

const WORDS = ["An", "experience", "beyond", "the", "senses."];

/** Full-screen moment. Desktop: pinned, the bottle grows on scroll, then the line appears word by word. */
export function Finale() {
  const root = useRef<HTMLElement>(null);
  useGsap(root, (mm) => {
    mm.add(MQ.desktop, () => {
      const tl = gsap.timeline({ scrollTrigger: { trigger: root.current, start: "top top", end: "+=120%", pin: true, scrub: 0.6, anticipatePin: 1 } });
      tl.fromTo("[data-finale-bottle]", { scale: 0.55 }, { scale: 1.12, ease: "none", duration: 1 }, 0)
        .fromTo("[data-glow]", { opacity: 0.35, scale: 0.7 }, { opacity: 1, scale: 1.2, ease: "none", duration: 1 }, 0)
        // The line only drifts into place: it is readable from the moment the section is on screen.
        .fromTo("[data-finale-word]", { y: 26 }, { y: 0, stagger: 0.07, duration: 0.25, ease: EASE }, 0.15);
    });
    mm.add(MQ.lite, () => {
      const st = { trigger: root.current, start: "top 95%" };
      gsap.from("[data-finale-bottle]", { scale: 0.8, duration: 0.9, ease: EASE, scrollTrigger: st });
      gsap.from("[data-finale-word]", { y: 22, stagger: 0.08, duration: 0.8, ease: EASE, delay: 0.15, scrollTrigger: st });
    });
  });

  return (
    <section ref={root} aria-label="An experience beyond the senses" className="relative isolate flex min-h-[max(100svh,36rem)] flex-col items-center justify-center overflow-hidden py-16">
      <div data-glow className="absolute left-1/2 top-1/2 -z-10 size-[min(120vw,60rem)] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,var(--rouge),transparent)] opacity-80" />
      <div data-finale-bottle>
        <Pic name="bottle-bois-rouge" alt="Bois Rouge bottle" sizes="(max-width: 1024px) 50vw, 24vw" className="h-[clamp(13rem,40svh,26rem)] w-auto object-contain drop-shadow-[0_30px_60px_rgba(0,0,0,0.7)]" />
      </div>
      <h2 aria-label={WORDS.join(" ")} className="wrap mt-8 flex flex-wrap justify-center gap-x-[0.3em] text-center text-[clamp(2rem,1.2rem+3.6vw,5rem)] italic text-cream">
        {WORDS.map((w) => (
          <span key={w} data-finale-word aria-hidden="true" className="inline-block">
            {w}
          </span>
        ))}
      </h2>
    </section>
  );
}
