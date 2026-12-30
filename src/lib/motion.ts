import { useLayoutEffect, type DependencyList, type RefObject } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
  // The address bar sliding away on phones must not re-measure the page mid-swipe.
  ScrollTrigger.config({ ignoreMobileResize: true });
}

export { gsap, ScrollTrigger };

export const EASE = "power3.out";

/** Scroll-controlled trigger for phones and tablets: holds the section when it fits the screen, otherwise follows it past. */
export function touchScrub(section: HTMLElement): ScrollTrigger.Vars {
  if (section.offsetHeight > window.innerHeight * 1.15) return { trigger: section, start: "top 70%", end: "bottom 90%", scrub: 0.5 };
  return {
    trigger: section,
    // A section slightly taller than the screen is held once its bottom is in view, so nothing below is cut off.
    start: () => (section.offsetHeight > window.innerHeight ? "bottom bottom" : "top top"),
    end: "+=90%",
    pin: true,
    scrub: 0.5,
    anticipatePin: 1,
    invalidateOnRefresh: true,
  };
}

/** desktop = full cinematic motion; lite = phones, tablets and touch screens (no pinning, no parallax). */
export const MQ = {
  desktop: "(min-width: 1025px) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
  lite: "(prefers-reduced-motion: no-preference) and (max-width: 1024.98px), (prefers-reduced-motion: no-preference) and (pointer: coarse)",
  motion: "(prefers-reduced-motion: no-preference)",
};

/**
 * Runs GSAP setup scoped to a section and reverts every tween and ScrollTrigger on unmount or route change.
 * A layout effect, so a pinned section is moved back out of its pin wrapper before React removes it from the page.
 */
export function useGsap(scope: RefObject<HTMLElement | null>, setup: (mm: gsap.MatchMedia) => void, deps: DependencyList = []) {
  useLayoutEffect(() => {
    if (!scope.current) return;
    const mm = gsap.matchMedia(scope.current);
    setup(mm);
    return () => mm.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
