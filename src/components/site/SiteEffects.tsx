import { useLocation } from "@tanstack/react-router";
import Lenis from "lenis";
import { useEffect, useRef } from "react";
import { gsap, MQ, ScrollTrigger } from "@/lib/motion";

/** Lenis smooth scrolling on desktop, driven by the GSAP ticker so ScrollTrigger and Lenis stay in step. */
export function SmoothScroll() {
  const lenisRef = useRef<Lenis | null>(null);
  const pathname = useLocation({ select: (l) => l.pathname });
  const lastPath = useRef(pathname);

  useEffect(() => {
    if (!window.matchMedia(MQ.desktop).matches) return;
    const lenis = new Lenis({ lerp: 0.1, anchors: true });
    lenisRef.current = lenis;
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  // Only on a real page change: a visitor who starts scrolling while the first page loads is not pulled back up.
  useEffect(() => {
    if (lastPath.current === pathname) return;
    lastPath.current = pathname;
    lenisRef.current?.scrollTo(0, { immediate: true, force: true });
    const id = window.setTimeout(() => ScrollTrigger.refresh(), 120);
    return () => window.clearTimeout(id);
  }, [pathname]);

  /*
   * Scroll animations measure where each section sits. Fonts, pictures and offers arriving later move the sections,
   * so the positions are measured again whenever the page height changes. Without this a held section can start
   * early and cover its neighbours, or text can wait for a scroll position that never comes.
   */
  useEffect(() => {
    let height = document.body.offsetHeight;
    let id = 0;
    const refresh = () => {
      window.clearTimeout(id);
      id = window.setTimeout(() => {
        ScrollTrigger.refresh();
        height = document.body.offsetHeight;
      }, 200);
    };
    const ro = new ResizeObserver(() => {
      if (Math.abs(document.body.offsetHeight - height) > 1) refresh();
    });
    ro.observe(document.body);
    void document.fonts?.ready.then(refresh);
    window.addEventListener("load", refresh);
    return () => {
      window.clearTimeout(id);
      ro.disconnect();
      window.removeEventListener("load", refresh);
    };
  }, []);

  return null;
}

/**
 * Marks every [data-reveal] element with data-in as it scrolls into view, including ones added later.
 * An attribute, not a class: React rewrites the class list when a component updates, and would hide the element again.
 */
export function RevealObserver() {
  useEffect(() => {
    // Tells the stylesheet that reveals are running; without it everything shows by itself after a few seconds.
    document.documentElement.setAttribute("data-fx", "");
    // Touch screens are swiped quickly, so reveals start earlier there.
    const early = window.matchMedia(MQ.desktop).matches ? "12%" : "30%";
    const show = (el: Element) => el.setAttribute("data-in", "");
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          show(e.target);
          // A rising line starts fully hidden inside its mask, so its mask is watched and reveals it.
          for (const child of e.target.children) if (child.matches('[data-reveal="line"]')) show(child);
          io.unobserve(e.target);
        }
      },
      // Starts just before an element enters the screen, so a fast swipe never lands on an empty dark area.
      { rootMargin: `0px 0px ${early} 0px`, threshold: 0 },
    );
    const SEL = "[data-reveal]:not([data-in]), .mask-reveal:not([data-in])";
    const watch = (el: Element) => io.observe(el.matches('[data-reveal="line"]') ? (el.parentElement ?? el) : el);
    const scan = (root: ParentNode) => root.querySelectorAll(SEL).forEach(watch);
    scan(document);
    const mo = new MutationObserver((muts) => {
      for (const m of muts)
        m.addedNodes.forEach((n) => {
          if (!(n instanceof Element)) return;
          if (n.matches(SEL)) watch(n);
          scan(n);
        });
    });
    mo.observe(document.body, { childList: true, subtree: true });
    return () => {
      io.disconnect();
      mo.disconnect();
    };
  }, []);
  return null;
}
