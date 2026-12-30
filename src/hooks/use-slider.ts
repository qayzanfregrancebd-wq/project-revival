import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";

export const SLIDE_MS = 450;
/** Arrows, dots and taps: a calm start and a calm stop. */
const EASE_IN_OUT = "cubic-bezier(0.65, 0, 0.35, 1)";
/** After a swipe the cards are already moving, so they only need to slow down. */
const EASE_RELEASE = "cubic-bezier(0.22, 0.8, 0.3, 1)";
/** Finger travel before a touch counts as a swipe. */
const SLOP = 8;
/** How far a flick carries on: milliseconds of the release speed. */
const MOMENTUM_MS = 180;

/**
 * Centre-focused slider moved with translate3d (GPU only, no layout work per frame).
 * Vertical swipes stay with the page: the viewport must have `touch-action: pan-y`.
 */
export function useSlider(count: number, initial: number) {
  const viewport = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLUListElement>(null);
  const [active, setActive] = useState(initial);
  const current = useRef(initial);
  const offset = useRef(0);
  const dragged = useRef(false);
  const gesture = useRef<{
    id: number;
    x: number;
    y: number;
    base: number;
    locked: boolean;
    samples: { x: number; t: number }[];
  } | null>(null);

  const clamp = (i: number) => Math.max(0, Math.min(count - 1, i));
  const cards = () => Array.from(track.current?.querySelectorAll<HTMLElement>("[data-card]") ?? []);
  /** The track position that centres card i. offsetLeft ignores the cards' scaling, so this is stable mid-animation. */
  const positionOf = (card: HTMLElement) =>
    ((viewport.current?.clientWidth ?? 0) - card.offsetWidth) / 2 - card.offsetLeft;

  const move = (x: number, ease?: string) => {
    const el = track.current;
    if (!el) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.style.transition = ease && !still ? `transform ${SLIDE_MS}ms ${ease}` : "none";
    el.style.transform = `translate3d(${x}px, 0, 0)`;
    offset.current = x;
  };

  const select = (i: number) => {
    current.current = i;
    setActive(i);
  };

  const goTo = (i: number, ease: string | undefined = EASE_IN_OUT) => {
    const next = clamp(i);
    const card = cards()[next];
    if (!card) return;
    select(next);
    move(positionOf(card), ease);
  };

  const nearest = (x: number) => {
    let best = 0;
    let distance = Infinity;
    cards().forEach((card, i) => {
      const d = Math.abs(positionOf(card) - x);
      if (d < distance) [best, distance] = [i, d];
    });
    return best;
  };

  // Place the first card before paint, and again only when the width changes (not when a phone's address bar moves).
  useLayoutEffect(() => {
    const el = viewport.current;
    if (!el) return;
    goTo(current.current, "");
    if (typeof ResizeObserver === "undefined") return;
    let width = el.clientWidth;
    const ro = new ResizeObserver(() => {
      if (el.clientWidth === width) return;
      width = el.clientWidth;
      goTo(current.current, "");
    });
    ro.observe(el);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count]);

  // Load every card's pictures as the section comes near, so none pops in halfway through a slide.
  useEffect(() => {
    const el = viewport.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        el.querySelectorAll("img").forEach((img) => (img.loading = "eager"));
        io.disconnect();
      },
      { rootMargin: "400px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [count]);

  // Sideways trackpad scrolling: one card per gesture. Up and down still scrolls the page.
  useEffect(() => {
    const el = viewport.current;
    if (!el) return;
    let busy = false;
    let idle = 0;
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      window.clearTimeout(idle);
      idle = window.setTimeout(() => (busy = false), 160);
      if (busy || Math.abs(e.deltaX) < 10) return;
      busy = true;
      goTo(current.current + Math.sign(e.deltaX));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      el.removeEventListener("wheel", onWheel);
      window.clearTimeout(idle);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count]);

  const onPointerDown = (e: ReactPointerEvent) => {
    if (!e.isPrimary || e.button !== 0) return;
    dragged.current = false;
    gesture.current = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      base: offset.current,
      locked: false,
      samples: [],
    };
  };

  const onPointerMove = (e: ReactPointerEvent) => {
    const g = gesture.current;
    const el = track.current;
    if (!g || g.id !== e.pointerId || !el) return;
    if (!g.locked) {
      const dx = e.clientX - g.x;
      const dy = e.clientY - g.y;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < SLOP) return;
      if (Math.abs(dy) >= Math.abs(dx)) {
        gesture.current = null;
        return;
      }
      // Pick the track up exactly where it is, even in the middle of a slide, so nothing jumps.
      const now = getComputedStyle(el).transform;
      g.base =
        now && now !== "none" && typeof DOMMatrixReadOnly !== "undefined"
          ? new DOMMatrixReadOnly(now).m41
          : offset.current;
      g.x = e.clientX;
      g.locked = true;
      dragged.current = true;
      e.currentTarget.setPointerCapture?.(e.pointerId);
    }
    const all = cards();
    const first = all[0];
    const last = all[all.length - 1];
    if (!first || !last) return;
    const max = positionOf(first);
    const min = positionOf(last);
    let x = g.base + e.clientX - g.x;
    // A soft pull past either end.
    if (x > max) x = max + (x - max) * 0.3;
    if (x < min) x = min + (x - min) * 0.3;
    move(x);
    g.samples.push({ x: e.clientX, t: e.timeStamp });
    while (g.samples.length > 2 && e.timeStamp - g.samples[0]!.t > 100) g.samples.shift();
    const near = nearest(x);
    if (near !== current.current) select(near);
  };

  const release = (e: ReactPointerEvent) => {
    const g = gesture.current;
    if (!g || g.id !== e.pointerId) return;
    gesture.current = null;
    if (!g.locked) return;
    const a = g.samples[0];
    const b = g.samples[g.samples.length - 1];
    // A finger that rested before lifting carries no momentum.
    const speed = a && b && b.t > a.t && e.timeStamp - b.t < 80 ? (b.x - a.x) / (b.t - a.t) : 0;
    const from = nearest(g.base);
    let target = nearest(offset.current + speed * MOMENTUM_MS);
    // A quick flick, or a slower drag of a fifth of a card, still turns one card.
    const moved = offset.current - g.base;
    const far = Math.abs(moved) > (cards()[from]?.offsetWidth ?? 0) * 0.2;
    if (target === from) target = from - Math.sign(Math.abs(speed) > 0.3 ? speed : far ? moved : 0);
    // Even a hard flick travels at most two cards.
    goTo(Math.max(from - 2, Math.min(from + 2, target)), EASE_RELEASE);
  };

  /** A swipe that ends on a link or card must not also click it. */
  const onClickCapture = (e: MouseEvent) => {
    if (!dragged.current) return;
    dragged.current = false;
    e.preventDefault();
    e.stopPropagation();
  };

  return {
    active,
    goTo,
    track,
    viewport,
    handlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp: release,
      onPointerCancel: release,
      onClickCapture,
      onDragStart: (e: MouseEvent) => e.preventDefault(),
    },
  };
}
