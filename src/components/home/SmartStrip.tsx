import { useEffect, useRef, type ReactNode } from "react";

const OFFSET = "--strip-offset";

/**
 * The announcement strip scrolls with the page until it reaches the top, then stays there (CSS sticky).
 * Nothing here moves or hides the strip. The script only tells the site header to sit below it.
 */
export function SmartStrip({ children }: { children: ReactNode }) {
  const strip = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = strip.current;
    if (!el) return;
    const root = document.documentElement;
    const update = () => {
      if (el.getBoundingClientRect().top <= 0) root.style.setProperty(OFFSET, `${el.offsetHeight}px`);
      else root.style.removeProperty(OFFSET);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      root.style.removeProperty(OFFSET);
    };
  }, []);

  return (
    <div ref={strip} data-sticky-strip className="sticky top-0 z-[45]">
      {children}
    </div>
  );
}
