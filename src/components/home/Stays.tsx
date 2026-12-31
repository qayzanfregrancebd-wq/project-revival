import { useContent, ContentLink } from "@/hooks/use-website-content";
import { ArrowRight } from "lucide-react";
import type { CSSProperties } from "react";
import { Pic } from "@/components/site/Pic";

const NOTES = [
  { img: "note-lavender", top: "Top Notes", name: "Lavender" },
  { img: "note-cinnamon", top: "Middle Notes", name: "Cinnamon" },
  { img: "note-amber", top: "Base Notes", name: "Amber" },
];

export function Stays() {
  const c = useContent("stays");
  return (
    <section aria-label="A fragrance that stays" className="relative overflow-hidden border-y border-border py-[clamp(3.5rem,7vw,7rem)]">
      <div className="smoke left-[25%] top-0 h-full w-[50%]" />
      <div className="wrap relative grid items-center gap-10 md:grid-cols-2 lg:grid-cols-[1fr_auto_1fr] lg:gap-14">
        <div className="text-center md:text-left">
          <p className="eyebrow" data-reveal>
            {c("eyebrow")}
          </p>
          <h2 className="mt-4 text-[clamp(2.5rem,1.6rem+3.4vw,4.75rem)] text-copper">
            <span className="line-mask">
              <span className="block" data-reveal="line">
                {c("line1")}
              </span>
            </span>
            <span className="line-mask">
              <span className="block" data-reveal="line" style={{ "--d": "0.1s" } as CSSProperties}>
                {c("line2")}
              </span>
            </span>
          </h2>
          <p className="mx-auto mt-5 max-w-sm text-cream/85 md:mx-0" data-reveal style={{ "--d": "0.2s" } as CSSProperties}>
            {c("description")}
          </p>
          <div className="mt-4" data-reveal style={{ "--d": "0.3s" } as CSSProperties}>
            <ContentLink href={c("link")} className="link-arrow">
              {c("cta")} <ArrowRight className="size-4" />
            </ContentLink>
          </div>
        </div>

        <div className="flex justify-center md:max-lg:order-last md:max-lg:col-span-2" data-reveal>
          <Pic name={c("bottle")} alt="Qayzan Signature bottle" sizes="(max-width: 768px) 50vw, 22vw" className="float-y h-[clamp(14rem,32vw,24rem)] w-auto object-contain drop-shadow-[0_30px_40px_rgba(0,0,0,0.6)]" />
        </div>

        <div className="lg:border-l lg:border-border lg:pl-14">
          <p className="eyebrow text-center" data-reveal>
            {c("notes_title")}
          </p>
          <ul className="mt-6 grid grid-cols-3 gap-3">
            {NOTES.map((n, i) => (
              <li key={n.name} className="text-center" data-reveal="pop" style={{ "--d": `${0.1 + i * 0.1}s` } as CSSProperties}>
                <div tabIndex={0} className="mx-auto aspect-square w-[min(100%,7.5rem)] overflow-hidden rounded-full border border-copper/50 transition-transform duration-700 ease-(--ease-out) hover:rotate-6 hover:scale-105 focus:rotate-6 focus:scale-105 active:rotate-6 active:scale-105">
                  <Pic name={c(`note_${i}_image`,n.img)} alt={n.name} sizes="120px" className="size-full object-cover" />
                </div>
                <p className="mt-3 text-sm text-cream">{c(`note_${i}_top`,n.top)}</p>
                <p className="text-sm text-muted-foreground">{c(`note_${i}_name`,n.name)}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
