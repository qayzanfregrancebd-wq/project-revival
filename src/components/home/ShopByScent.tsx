import { useContent, ContentLink } from "@/hooks/use-website-content";
import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { useState } from "react";
import { Pic } from "@/components/site/Pic";
import { SectionTitle } from "./Collections";

export const SCENTS = [
  { name: "Woody", left: "scene-wood-smoke", right: "note-cinnamon" },
  { name: "Oriental", left: "collection-middle-eastern", right: "note-amber" },
  { name: "Fresh", left: "note-lavender", right: "scene-hero" },
  { name: "Gourmand", left: "note-amber", right: "collection-decants" },
  { name: "Floral", left: "scene-bois-rouge", right: "note-lavender" },
] as const;

function Stack({ side, active }: { side: "left" | "right"; active: number }) {
  const c=useContent("scents");
  return (
    <div className="relative aspect-[3/4] w-full overflow-hidden border border-border">
      {SCENTS.map((s, i) => (
        <Pic
          key={s.name}
          name={c(`scent_${i}_${side}`,s[side])}
          alt=""
          sizes="(max-width: 1024px) 44vw, 24vw"
          className={`absolute inset-0 size-full object-cover transition-opacity duration-900 ease-(--ease-out) ${i === active ? "opacity-100" : "opacity-0"}`}
        />
      ))}
    </div>
  );
}

/** Hover, tap or keyboard focus picks a scent family: its word turns italic and bright, the others dim, and both side images crossfade. */
export function ShopByScent() {
  const c = useContent("scents");
  const [active, setActive] = useState(0);
  const current = SCENTS[active] ?? SCENTS[0];
  return (
    <section aria-label="Shop by scent" className="py-[clamp(3.5rem,7vw,7rem)]">
      <div className="wrap">
        <SectionTitle eyebrow={c("eyebrow")} title={c("title")} />
        <div className="mt-[clamp(1.75rem,4vw,3.5rem)] grid grid-cols-2 items-center gap-4 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] lg:gap-[clamp(2rem,5vw,6rem)]">
          <div data-reveal className="max-lg:order-2 lg:max-w-sm lg:justify-self-end lg:w-full">
            <Stack side="left" active={active} />
          </div>
          <div className="col-span-2 text-center max-lg:order-1 lg:col-span-1" data-reveal>
            <ul className="grid">
              {SCENTS.map((s, i) => (
                <li key={s.name}>
                  <button
                    type="button"
                    aria-pressed={i === active}
                    onMouseEnter={() => setActive(i)}
                    onFocus={() => setActive(i)}
                    onClick={() => setActive(i)}
                    className={`min-h-11 px-4 font-display text-[clamp(2.4rem,1.6rem+4vw,5.5rem)] leading-[1.05] transition-[opacity,color] duration-500 ${
                      i === active ? "italic text-copper opacity-100" : "text-cream opacity-55"
                    }`}
                  >
                    {s.name}
                  </button>
                </li>
              ))}
            </ul>
            <Link to="/shop" search={{ scent: current.name }} className="link-arrow mt-4">
              {c("cta")} {current.name} <ArrowRight className="size-4" />
            </Link>
          </div>
          <div data-reveal className="max-lg:order-3 lg:max-w-sm lg:w-full" style={{ "--d": "0.1s" } as React.CSSProperties}>
            <Stack side="right" active={active} />
          </div>
        </div>
      </div>
    </section>
  );
}
