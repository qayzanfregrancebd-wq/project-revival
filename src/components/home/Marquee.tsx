import { useContent, ContentLink } from "@/hooks/use-website-content";
import { useRef } from "react";
import { gsap, MQ, useGsap } from "@/lib/motion";

const ITEMS = ["Designer & Niche", "Middle Eastern", "Perfume Decants", "3ml · 6ml · 10ml · 15ml · 30ml", "Cash on Delivery", "Delivery across Bangladesh"];

/** Endless strip. It always drifts, and speeds up with how fast the page is being scrolled. */
export function Marquee() {
  const c = useContent("marquee");
  const root = useRef<HTMLDivElement>(null);
  useGsap(root, (mm) => {
    mm.add(MQ.motion, () => {
      const track = root.current?.querySelector<HTMLElement>("[data-track]");
      if (!track) return;
      let x = 0;
      let lastY = window.scrollY;
      const tick = (_t: number, dt: number) => {
        const y = window.scrollY;
        const boost = Math.min(Math.abs(y - lastY) * 2.2, 60);
        lastY = y;
        const half = track.scrollWidth / 2;
        x -= ((70 * dt) / 1000) * (1 + boost / 6);
        if (half > 0 && -x >= half) x += half;
        gsap.set(track, { x });
      };
      gsap.ticker.add(tick);
      return () => gsap.ticker.remove(tick);
    });
  });

  return (
    <div ref={root} className="overflow-hidden border-y border-border bg-background py-4">
      <div data-track className="flex w-max will-change-transform">
        {[0, 1].map((k) => (
          <ul key={k} aria-hidden={k === 1} className="flex shrink-0 items-center">
            {c("items", ITEMS.join("\n")).split("\n").filter(Boolean).map((t) => (
              <li key={t} className="flex items-center whitespace-nowrap font-display text-[clamp(1.1rem,0.9rem+0.9vw,1.75rem)] uppercase tracking-[0.18em] text-cream/80">
                <span className="px-[clamp(1rem,2.4vw,2.5rem)]">{t}</span>
                <span className="text-copper">✦</span>
              </li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  );
}
