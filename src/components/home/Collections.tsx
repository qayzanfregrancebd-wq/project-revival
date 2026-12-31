import { useContent, ContentLink } from "@/hooks/use-website-content";
import { ArrowRight } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import { Pic } from "@/components/site/Pic";

export function SectionTitle({ eyebrow, title }: { eyebrow?: string; title: string }) {
  return (
    <div className="text-center" data-reveal>
      {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
      <div className="mt-2 flex items-center justify-center gap-[clamp(0.75rem,2vw,1.75rem)]">
        <span className="h-px min-w-6 max-w-28 flex-1 bg-copper/40" />
        <h2 className="font-sans text-[clamp(0.95rem,0.8rem+0.9vw,1.6rem)] font-light uppercase tracking-[0.38em] text-copper">{title}</h2>
        <span className="h-px min-w-6 max-w-28 flex-1 bg-copper/40" />
      </div>
    </div>
  );
}

function Card({ i, title, sub, children, link }: { i: number; title: string; sub: string; children: ReactNode; link: ReactNode }) {
  return (
    <article data-reveal style={{ "--d": `${i * 0.1}s` } as CSSProperties} className="frame-draw group relative min-w-0 border border-border">
      <div className="mask-reveal relative aspect-[16/10] sm:aspect-[4/5] lg:aspect-[2/1]" style={{ "--d": `${i * 0.1 + 0.15}s` } as CSSProperties}>
        <div className="absolute inset-0 transition-transform duration-[1.1s] ease-(--ease-out) group-hover:scale-108 group-active:scale-108 group-focus-within:scale-108">{children}</div>
        <div className="absolute inset-0 bg-linear-to-t from-background via-background/40 to-transparent lg:bg-linear-to-l lg:from-background lg:via-background/65 lg:to-transparent" />
      </div>
      <div className="absolute inset-x-0 bottom-0 z-[5] p-4 lg:inset-y-0 lg:left-auto lg:right-0 lg:flex lg:w-[46%] lg:flex-col lg:justify-center lg:p-6">
        <h3 className="text-[clamp(1.4rem,1.1rem+1vw,2rem)] text-cream">{title}</h3>
        <p className="mt-1 text-sm text-muted-foreground">{sub}</p>
        {link}
      </div>
    </article>
  );
}

const cover = "after:absolute after:inset-0 after:z-[6]";

export function Collections() {
  const c = useContent("collections");
  return (
    <section className="py-[clamp(3.5rem,7vw,7rem)]">
      <div className="wrap">
        <SectionTitle eyebrow={c("eyebrow")} title={c("title")} />
        <div className="mt-[clamp(1.75rem,4vw,3.5rem)] grid gap-4 sm:grid-cols-3 lg:gap-5">
          <Card
            i={0}
            title={c("card_0_title")}
            sub={c("card_0_sub")}
            link={
              <ContentLink href={c("card_0_link")} className={`link-arrow mt-1 ${cover}`}>
                {c("card_0_cta")} <ArrowRight className="size-4" />
              </ContentLink>
            }
          >
            <Pic name={c("card_0_image")} alt="" sizes="(max-width: 640px) 92vw, 32vw" className="size-full object-cover opacity-70" />
            <Pic name={c("bottle")} alt="Kenzo Homme bottle" sizes="(max-width: 640px) 30vw, 12vw" className="absolute bottom-[8%] left-[12%] h-[78%] w-auto object-contain lg:left-[14%]" />
          </Card>
          <Card
            i={1}
            title={c("card_1_title")}
            sub={c("card_1_sub")}
            link={
              <ContentLink href={c("card_1_link")} className={`link-arrow mt-1 ${cover}`}>
                {c("card_1_cta")} <ArrowRight className="size-4" />
              </ContentLink>
            }
          >
            <Pic name={c("card_1_image")} alt="Ornate gold attar bottle" sizes="(max-width: 640px) 92vw, 32vw" className="size-full object-cover object-left" />
          </Card>
          <Card
            i={2}
            title={c("card_2_title")}
            sub={c("card_2_sub")}
            link={
              <ContentLink href={c("card_2_link")} className={`link-arrow mt-1 ${cover}`}>
                {c("card_2_cta")} <ArrowRight className="size-4" />
              </ContentLink>
            }
          >
            <Pic name={c("card_2_image")} alt="Decant vials" sizes="(max-width: 640px) 92vw, 32vw" className="size-full object-cover object-left" />
          </Card>
        </div>
      </div>
    </section>
  );
}
