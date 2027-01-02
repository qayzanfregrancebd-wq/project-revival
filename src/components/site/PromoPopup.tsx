import * as Dialog from "@radix-ui/react-dialog";
import { useLocation, useRouter } from "@tanstack/react-router";
import { X } from "lucide-react";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { destinationProblem, followInApp } from "@/lib/link";
import { deviceOf, promoAllowed, promoDue, promoImageUrl, type Device, type Promo } from "@/lib/promo";
import { getPromo } from "@/lib/promo.functions";
import { PRELOADER_MS } from "./Preloader";

/** The poster modal. The picture keeps its own shape: it is only ever scaled to fit the screen. */
export function PromoModal({ src, open, onClose, radius = 20, href, push }: { src: string; open: boolean; onClose: () => void; radius?: number | undefined; href?: string | null | undefined; push?: (path: string) => void }) {
  const link = href && !destinationProblem(href) ? href : null;
  const follow = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    followInApp(e, (path) => push?.(path));
    // Closed after the click finishes: removing the link any earlier would cancel an outside page.
    window.setTimeout(onClose, 0);
  };
  return (
    <Dialog.Root open={open} onOpenChange={(o) => (o ? undefined : onClose())}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[200] bg-black/75 backdrop-blur-sm data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:duration-500" />
        <Dialog.Content style={{ borderRadius: radius }} aria-describedby={undefined} data-lenis-prevent className="fixed left-1/2 top-1/2 z-[201] w-max -translate-x-1/2 -translate-y-1/2 overflow-hidden border border-copper/40 bg-card shadow-2xl outline-none data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:duration-500">
          <Dialog.Title className="sr-only">Qayzan Fragrance promotion</Dialog.Title>
          {link ? (
            <a href={link} onClick={follow} className="block">
              <img src={src} alt="Qayzan Fragrance promotional poster" className="block h-auto w-auto max-h-[calc(100dvh-2rem)] max-w-[min(calc(100vw-2rem),30rem)]" />
            </a>
          ) : (
            <img src={src} alt="Qayzan Fragrance promotional poster" className="block h-auto w-auto max-h-[calc(100dvh-2rem)] max-w-[min(calc(100vw-2rem),30rem)]" />
          )}
          <Dialog.Close aria-label="Close promotion" className="absolute right-3 top-3 grid size-11 place-items-center rounded-full border border-copper/50 bg-background/80 text-cream transition-colors hover:text-copper">
            <X className="size-5" />
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

const storageFor = (f: Promo["frequency"]) => (f === "session" ? window.sessionStorage : window.localStorage);

export function PromoPopup() {
  const pathname = useLocation({ select: (l) => l.pathname });
  const [promo, setPromo] = useState<Promo | null>(null);
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const shown = useRef(false);
  const dismissed = useRef(false);
  const [device, setDevice] = useState<Device | null>(null);

  // Settings are read again on each page change and when the visitor returns to the tab.
  useEffect(() => {
    const load = () => {
      if (document.visibilityState === "visible") getPromo().then(setPromo).catch(console.error);
    };
    load();
    document.addEventListener("visibilitychange", load);
    return () => document.removeEventListener("visibilitychange", load);
  }, [pathname]);

  useEffect(() => {
    const read = () => setDevice(deviceOf(window.innerWidth, window.innerHeight, window.matchMedia("(pointer: coarse)").matches));
    read();
    window.addEventListener("resize", read);
    return () => window.removeEventListener("resize", read);
  }, []);

  useEffect(() => {
    if (!device || !promo?.image_path || !promoAllowed(promo, pathname, device, Date.now())) {
      setOpen(false);
      return;
    }
    if (shown.current) {
      // Hidden by a resize or page change, not closed by the visitor: bring it back.
      if (!dismissed.current) setOpen(true);
      return;
    }
    const key = `qz-promo:${promo.image_path}`; // a new poster counts as a new campaign
    try {
      const seen = storageFor(promo.frequency).getItem(key);
      if (!promoDue(promo.frequency, seen ? Number(seen) : null, Date.now())) return;
    } catch {
      /* storage blocked: show once for this page load */
    }
    let timer = 0;
    let cancelled = false;
    const img = new Image();
    // Opens only once the poster has loaded, so a broken popup is never shown.
    img.onload = () => {
      if (cancelled) return;
      // Waits for the intro curtain to lift first.
      const intro = Math.max(0, PRELOADER_MS + 700 - performance.now());
      timer = window.setTimeout(() => {
        shown.current = true;
        setOpen(true);
        try {
          storageFor(promo.frequency).setItem(key, String(Date.now()));
        } catch {
          /* ignore */
        }
      }, Math.max(intro, promo.delay_seconds * 1000));
    };
    img.src = promoImageUrl(promo.image_path);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [promo, pathname, device]);

  return promo?.image_path ? <PromoModal href={promo.link_url} push={(path) => router.history.push(path)} radius={promo.corner_radius} src={promoImageUrl(promo.image_path)} open={open} onClose={() => { dismissed.current = true; setOpen(false); }} /> : null;
}
