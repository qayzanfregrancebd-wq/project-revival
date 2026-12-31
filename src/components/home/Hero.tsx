import { useContent, ContentLink } from "@/hooks/use-website-content";
import { ArrowLeft, ArrowRight, Pause, Play } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties, type TouchEvent } from "react";
import { Pic, preloadPic } from "@/components/site/Pic";
import { PRELOADER_MS } from "@/components/site/Preloader";
import { EASE, gsap, MQ, useGsap } from "@/lib/motion";

const SLIDES = [
  { image: "bottle-signature", eyebrow: "The Art of Fragrance", l1: "Discover Your", l2: "Signature.", body: "A fragrance is more than a scent. It's an expression of who you are.", cta: "Explore Collection", slug: null },
  { image: "bottle-bois-rouge", eyebrow: "New Arrival", l1: "Bois", l2: "Rouge.", body: "Bold. Passionate. Timeless.", cta: "Explore Now", slug: "bois-rouge" },
  { image: "photo-hawas-ice", eyebrow: "Fresh • Aquatic • Aromatic", l1: "Hawas", l2: "Ice.", body: "A crisp, icy aquatic made for long, warm days.", cta: "View Details", slug: "hawas-ice" },
  { image: "photo-khamrah-qahwa", eyebrow: "Warm • Sweet • Gourmand", l1: "Khamrah", l2: "Qahwa.", body: "A coffee-kissed gourmand with a sweet, lingering trail.", cta: "View Details", slug: "khamrah-qahwa" },
] as const;

const AUTOPLAY_MS = 6500;
const BOTTLE_SIZES = "(max-width: 1024px) 60vw, 34vw";
const EMBERS = Array.from({ length: 14 }, (_, i) => ({
  left: `${8 + ((i * 37) % 84)}%`,
  t: `${7 + (i % 5) * 1.6}s`,
  dl: `${(i * 0.9) % 7}s`,
  dx: `${((i % 2 ? 1 : -1) * (20 + ((i * 13) % 50)))}px`,
}));

export function Hero() {
  const c = useContent("hero");
  const root = useRef<HTMLElement>(null);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const shown = useRef(0);
  const intro = useRef<gsap.core.Timeline | null>(null);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const original = SLIDES[index] ?? SLIDES[0];
  const slide = { ...original, image: c(`slide_${index}_image`, original.image), eyebrow: c(`slide_${index}_eyebrow`, original.eyebrow), l1: c(`slide_${index}_l1`, original.l1), l2: c(`slide_${index}_l2`, original.l2), body: c(`slide_${index}_body`, original.body), cta: c(`slide_${index}_cta`, original.cta) };
  const go = (d: number) => setIndex((i) => (i + d + SLIDES.length) % SLIDES.length);

  // Autoplay starts only for visitors who have not asked for reduced motion; the pause button stops it.
  useEffect(() => {
    setPlaying(!window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);
  useEffect(() => {
    if (!playing) return;
    const id = setTimeout(() => go(1), AUTOPLAY_MS);
    return () => clearTimeout(id);
  }, [playing, index]);
  // The other slides' bottles download once the first screen is up, so a slide never comes in without its picture.
  useEffect(() => {
    const id = setTimeout(() => SLIDES.slice(1).forEach((s) => preloadPic(s.image, BOTTLE_SIZES)), PRELOADER_MS);
    return () => clearTimeout(id);
  }, []);

  // Entrance: wordmark letters rise, bottle rises tilted, then the wordmark dims and the headline reveals.
  useGsap(root, (mm) => {
    mm.add(MQ.motion, () => {
      const delay = Math.max(0, PRELOADER_MS - performance.now()) / 1000;
      const tl = gsap.timeline({ delay, defaults: { ease: EASE } });
      intro.current = tl;
      tl.set("[data-wordmark]", { opacity: 1 })
        .from("[data-letter]", { yPercent: 115, duration: 1.1, stagger: 0.07 }, 0)
        .from("[data-bottle]", { y: 140, rotate: -14, opacity: 0, duration: 1.2 }, 0.25)
        .to("[data-wordmark]", { opacity: 0.12, duration: 1 }, 1)
        .from("[data-line]", { yPercent: 110, duration: 1, stagger: 0.1 }, 1)
        .from("[data-fade]", { opacity: 0, y: 18, duration: 0.9, stagger: 0.1 }, 1.25);
    });
    // Mouse parallax on the bottle and the rocks: desktop only.
    mm.add(MQ.desktop, () => {
      const el = root.current;
      if (!el) return;
      const bx = gsap.quickTo("[data-parallax]", "x", { duration: 0.9, ease: EASE });
      const by = gsap.quickTo("[data-parallax]", "y", { duration: 0.9, ease: EASE });
      const rx = gsap.quickTo("[data-rocks]", "x", { duration: 1.2, ease: EASE });
      const ry = gsap.quickTo("[data-rocks]", "y", { duration: 1.2, ease: EASE });
      const move = (e: MouseEvent) => {
        const nx = e.clientX / window.innerWidth - 0.5;
        const ny = e.clientY / window.innerHeight - 0.5;
        bx(nx * 34);
        by(ny * 22);
        rx(nx * -18);
        ry(ny * -12);
      };
      el.addEventListener("mousemove", move);
      return () => el.removeEventListener("mousemove", move);
    });
  });

  // Slide change: bottle and headline come in again.
  useGsap(
    root,
    (mm) => {
      if (shown.current === index) return;
      shown.current = index;
      // The entrance is finished first, and every tween names its end state, so a quick tap can never leave text half hidden.
      intro.current?.progress(1);
      mm.add(MQ.motion, () => {
        const o = { ease: EASE, overwrite: "auto" as const };
        gsap.fromTo("[data-bottle]", { y: 70, rotate: -12, opacity: 0 }, { y: 0, rotate: -7, opacity: 1, duration: 1, ...o });
        gsap.fromTo("[data-line]", { yPercent: 110 }, { yPercent: 0, duration: 0.9, stagger: 0.1, ...o });
        gsap.fromTo("[data-fade]", { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.8, stagger: 0.08, delay: 0.15, ...o });
      });
    },
    [index],
  );

  const onTouchStart = (e: TouchEvent) => {
    const t = e.touches[0];
    touchStart.current = t && e.touches.length === 1 ? { x: t.clientX, y: t.clientY } : null;
  };
  const onTouchEnd = (e: TouchEvent) => {
    const start = touchStart.current;
    const end = e.changedTouches[0];
    touchStart.current = null;
    if (!start || !end) return;
    const dx = end.clientX - start.x;
    // Only a clearly sideways swipe turns the slide.
    if (Math.abs(dx) < 45 || Math.abs(dx) < Math.abs(end.clientY - start.y) * 1.5) return;
    go(dx < 0 ? 1 : -1);
  };

  const arrow = "grid size-11 place-items-center rounded-full border border-copper/50 text-copper transition-colors hover:bg-copper hover:text-background";

  return (
    <section
      ref={root}
      aria-roledescription="carousel"
      aria-label="Featured fragrances"
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
      className="relative isolate flex touch-pan-y min-h-[max(100svh,42rem)] items-center overflow-hidden pb-10 pt-24 lg:pb-0 lg:pt-20"
    >
      <div data-rocks className="absolute -inset-[3%] -z-20">
        <Pic name={c("background")} alt="" sizes="100vw" priority className="size-full object-cover" />
      </div>
      <div className="absolute inset-0 -z-10 bg-linear-to-t from-background via-background/55 to-background/30 lg:bg-linear-to-r lg:from-background lg:via-background/60 lg:to-transparent" />
      <div className="smoke -z-10 right-[-10%] top-[5%] h-[60%] w-[70%] lg:w-[45%]" />
      <div className="smoke -z-10 bottom-[-10%] left-[20%] h-[45%] w-[50%] max-lg:hidden" style={{ animationDelay: "-9s" }} />
      <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden="true">
        {EMBERS.map((e, i) => (
          <span key={i} className={`ember ${i > 4 ? "max-lg:hidden" : ""}`} style={{ left: e.left, "--t": e.t, "--dl": e.dl, "--dx": e.dx } as CSSProperties} />
        ))}
      </div>

      <p
        data-wordmark
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-[44%] -z-10 flex -translate-y-1/2 justify-center overflow-hidden font-display text-[clamp(4.5rem,23.5vw,26rem)] font-medium leading-[0.85] text-copper opacity-[0.12] lg:top-1/2"
      >
        {"QAYZAN".split("").map((ch, i) => (
          <span key={i} data-letter className="inline-block">
            {ch}
          </span>
        ))}
      </p>

      <div className="wrap grid items-center gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] lg:gap-10">
        <div className="order-2 min-w-0 text-center lg:order-1 lg:text-left">
          <p data-fade className="eyebrow">
            {slide.eyebrow}
          </p>
          <h1 className="mt-4 uppercase text-copper" aria-live="polite">
            <span className="line-mask">
              <span data-line className="block text-[clamp(1.9rem,1.2rem+3.2vw,4.25rem)] font-normal">
                {slide.l1}
              </span>
            </span>
            <span className="line-mask">
              <span data-line className="block text-[clamp(3rem,1.4rem+5.8vw,7.75rem)]">
                {slide.l2}
              </span>
            </span>
          </h1>
          <p data-fade className="mx-auto mt-5 max-w-sm text-[clamp(0.95rem,0.9rem+0.25vw,1.1rem)] text-cream/85 lg:mx-0">
            {slide.body}
          </p>
          <div data-fade className="mt-5">
            <ContentLink href={c(`slide_${index}_link`)} className="link-arrow">{slide.cta} <ArrowRight className="size-4" /></ContentLink>
            {c("secondary_text") ? <ContentLink href={c("secondary_link")} className="btn-ghost ml-4">{c("secondary_text")}</ContentLink> : null}
          </div>

          <div data-fade className="mt-6 flex items-center justify-center gap-4 lg:mt-10 lg:justify-start">
            <span className="text-xs tracking-[0.2em] text-cream tabular-nums">
              0{index + 1} / 0{SLIDES.length}
            </span>
            <span className="h-px w-24 overflow-hidden bg-cream/20" aria-hidden="true">
              <span
                key={`${index}-${playing}`}
                className="block h-full origin-left bg-copper"
                style={playing ? { animation: `line-fill ${AUTOPLAY_MS}ms linear both` } : { transform: `scaleX(${(index + 1) / SLIDES.length})` }}
              />
            </span>
            <button type="button" aria-label="Previous slide" onClick={() => go(-1)} className={arrow}>
              <ArrowLeft className="size-4" />
            </button>
            <button type="button" aria-label="Next slide" onClick={() => go(1)} className={arrow}>
              <ArrowRight className="size-4" />
            </button>
            <button type="button" onClick={() => setPlaying((p) => !p)} aria-label={playing ? "Pause slides" : "Play slides"} className={arrow}>
              {playing ? <Pause className="size-4" /> : <Play className="size-4" />}
            </button>
          </div>
        </div>

        <div className="order-1 flex justify-center lg:order-2">
          <div data-parallax>
            <div data-bottle style={{ transform: "rotate(-7deg)" }}>
              <div className="float-y">
                <Pic
                  key={slide.image}
                  name={slide.image}
                  alt={`${slide.l1} ${slide.l2}`.replace(".", "")}
                  sizes={BOTTLE_SIZES}
                  priority={index === 0}
                  className="h-[clamp(13rem,36svh,21rem)] w-auto max-w-[72vw] object-contain drop-shadow-[0_30px_40px_rgba(0,0,0,0.6)] lg:h-[min(66svh,42rem)] lg:max-w-full"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
