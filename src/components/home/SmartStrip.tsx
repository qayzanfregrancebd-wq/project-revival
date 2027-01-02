import { useEffect, useRef, type ReactNode } from "react";

/** Extra distance below the pin point before the strip first slides away. */
const HOLD = 80;
/** Scroll movement smaller than this is ignored, so a trembling finger cannot make the strip flicker. */
const STEP = 10;
const OFFSET = "--strip-offset";

/**
 * Keeps its child in place until it reaches the top of the screen, then pins it there:
 * hidden while scrolling down, shown again on the way up.
 * The outer box keeps the strip's height, so pinning never moves the page.
 */
export function SmartStrip({ children }: { children: ReactNode }) {
  const slot = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const box = slot.current;
    const el = strip.current;
    if (!box || !el) return;
    const root = document.documentElement;
    let last = window.scrollY;
    let pinned = false;
    let frame = 0;

    const show = (visible: boolean) => {
      el.style.transform = visible ? "translateY(0)" : "translateY(-100%)";
      // The site header moves down by this much, so the two never cover each other.
      root.style.setProperty(OFFSET, visible ? `${el.offsetHeight}px` : "0px");
    };
    const release = () => {
      pinned = false;
      el.removeAttribute("style");
      root.style.removeProperty(OFFSET);
    };
    const update = () => {
      frame = 0;
      const y = window.scrollY;
      const top = box.getBoundingClientRect().top;
      const moved = y - last;
      if (top > 0) {
        if (pinned) release();
        last = y;
        return;
      }
      if (!pinned) {
        pinned = true;
        box.style.height = `${el.offsetHeight}px`;
        Object.assign(el.style, { position: "fixed", top: "0", left: "0", right: "0", zIndex: "51" });
        // Arriving far past the pin point (a jump or a reload) starts hidden while going down.
        show(moved < 0 || -top <= el.offsetHeight + HOLD);
        last = y;
        // The slide is switched on after pinning, so pinning itself is instant.
        requestAnimationFrame(() => {
          if (pinned) el.style.transition = "transform 0.4s var(--ease-out)";
        });
        return;
      }
      if (Math.abs(moved) < STEP) return;
      last = y;
      if (moved < 0) show(true);
      else if (-top > el.offsetHeight + HOLD) show(false);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const onResize = () => {
      if (pinned) box.style.height = `${el.offsetHeight}px`;
      onScroll();
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      cancelAnimationFrame(frame);
      release();
    };
  }, []);

  return (
    <div ref={slot}>
      <div ref={strip}>{children}</div>
    </div>
  );
}
