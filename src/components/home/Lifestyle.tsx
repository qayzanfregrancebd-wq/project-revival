import { useContent, ContentLink } from "@/hooks/use-website-content";
import { useRef } from "react";
import { Pic } from "@/components/site/Pic";
import { gsap, MQ, useGsap } from "@/lib/motion";

const TOKENS: (string | { pill: string })[] = ["More", "than", "a", "fragrance.", { pill: "scene-wood-smoke" }, "It's", "a", { pill: "scene-bois-rouge" }, "lifestyle."];

/** Words brighten from 40% to 100% as the section scrolls by; pill images open between them. */
export function Lifestyle() {
  const c = useContent("lifestyle");
  const heading=c("heading");
  const tokens = heading === "More than a fragrance. It's a lifestyle." ? TOKENS : [...heading.split(/\s+/), {pill:c("image_0")}, {pill:c("image_1")}];
  const root = useRef<HTMLElement>(null);
  useGsap(root, (mm) => {
    mm.add(MQ.motion, () => {
      const st = { trigger: root.current, start: "top 92%", end: "center 58%", scrub: 0.4 };
      gsap.fromTo("[data-word]", { opacity: 0.4 }, { opacity: 1, stagger: 0.12, ease: "none", scrollTrigger: st });
      gsap.fromTo("[data-pill]", { scaleX: 0 }, { scaleX: 1, stagger: 0.3, ease: "none", scrollTrigger: st });
    });
  });

  return (
    <section ref={root} className="relative overflow-hidden py-[clamp(4.5rem,11vw,10rem)]">
      <div className="smoke left-[-10%] top-[10%] h-[80%] w-[40%]" />
      <div className="wrap relative">
        <h2
          aria-label={heading}
          className="mx-auto flex max-w-[20ch] flex-wrap items-center justify-center gap-x-[0.28em] gap-y-1 text-center text-[clamp(2.1rem,1.2rem+5vw,6.25rem)] uppercase tracking-[0.04em] text-cream"
        >
          {tokens.map((t, i) =>
            typeof t === "string" ? (
              <span key={i} data-word aria-hidden="true" className="motion-safe:opacity-40">
                {t}
              </span>
            ) : (
              <span key={i} data-pill aria-hidden="true" className="inline-block h-[0.72em] w-[1.55em] origin-left overflow-hidden rounded-full border border-copper/40 motion-safe:scale-x-0">
                <Pic name={t.pill === "scene-wood-smoke" ? c("image_0") : t.pill === "scene-bois-rouge" ? c("image_1") : t.pill} alt="" sizes="160px" className="size-full object-cover" />
              </span>
            ),
          )}
        </h2>
        <div className="mx-auto mt-8 h-10 w-px bg-copper/60" data-reveal="fade" />
      </div>
    </section>
  );
}
