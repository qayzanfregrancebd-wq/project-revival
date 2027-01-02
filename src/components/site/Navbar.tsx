import { useContent, ContentLink } from "@/hooks/use-website-content";
import { Link } from "@tanstack/react-router";
import { Menu, Search, ShoppingBag, User } from "lucide-react";
import { useEffect, useState } from "react";
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useCart } from "@/hooks/use-cart";
import { useStore } from "@/hooks/use-store";
import { Logo } from "./Logo";
import { SocialLinks } from "./SocialLinks";

export const NAV_LINKS = [
  { to: "/shop", label: "Shop" },
  { to: "/decants", label: "Decants" },
  { to: "/offers", label: "Offers" },
  { to: "/brands", label: "Brands" },
  { to: "/contact", label: "Contact" },
] as const;

export function Navbar() {
  const c=useContent("header");
  const links=NAV_LINKS.map((l,i)=>{ const n = l.to === "/contact" ? 5 : i; return {...l,label:c(`nav_${n}_label`,l.label),href:c(`nav_${n}_link`,l.to)}; });
  const { offers, settings } = useStore();
  const { count } = useCart();
  const hasOffer = offers.length > 0;
  const [solid, setSolid] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [open, setOpen] = useState(false);

  // Transparent at the top, blurred once scrolled; hides on the way down, returns on the way up.
  useEffect(() => {
    let last = window.scrollY;
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const y = window.scrollY;
        setSolid(y > 24);
        if (Math.abs(y - last) > 6) setHidden(y > last && y > 160);
        last = y;
        ticking = false;
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const iconBtn = "grid size-11 place-items-center text-cream transition-colors hover:text-copper";

  return (
    <header
      className={`fixed inset-x-0 top-[var(--strip-offset,0px)] z-50 border-b transition-[transform,top,background-color,border-color] duration-500 ease-(--ease-out) ${
        hidden && !open ? "-translate-y-full" : "translate-y-0"
      } ${solid ? "border-border bg-background/75 backdrop-blur-md" : "border-transparent bg-transparent"}`}
    >
      {c("announcement") ? <div className="border-b border-border bg-background text-center text-xs text-copper"><ContentLink href={c("announcement_link")} className="inline-flex min-h-8 items-center px-4">{c("announcement")}</ContentLink></div> : null}
      <div className="wrap grid h-16 grid-cols-[minmax(0,1fr)_auto] items-center gap-4 lg:h-20 lg:grid-cols-[1fr_auto_1fr]">
        <Link to="/" aria-label="Qayzan Fragrance home" className="justify-self-start">
          <Logo className="h-11 lg:h-14" eager />
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-[clamp(1.25rem,2.4vw,2.75rem)] lg:flex">
          {links.map((l) => (
            <ContentLink key={l.to} href={l.href} className="nav-link gap-2">
              {l.label}
              {l.to === "/offers" && hasOffer ? <span className="glow-dot" data-testid="offers-dot" aria-label="Offers running now" /> : null}
            </ContentLink>
          ))}
        </nav>

        <div className="flex items-center justify-self-end">
          <SocialLinks compact className="hidden items-center lg:flex" facebookUrl={settings.facebookUrl} instagramUrl={settings.instagramUrl} />
          <Link to="/shop" aria-label="Search the shop" className={`${iconBtn} max-sm:hidden`}>
            <Search className="size-5" strokeWidth={1.4} />
          </Link>
          <Link to="/admin" aria-label="Admin account" className={`${iconBtn} max-sm:hidden`}>
            <User className="size-5" strokeWidth={1.4} />
          </Link>
          <Link to="/cart" aria-label={`Bag, ${count} items`} className={`${iconBtn} relative`}>
            <ShoppingBag className="size-5" strokeWidth={1.4} />
            {count > 0 ? (
              <span className="absolute right-1 top-1.5 grid min-w-4 place-items-center rounded-full bg-copper px-1 text-[10px] font-medium leading-4 text-background">
                {count}
              </span>
            ) : null}
          </Link>

          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <button type="button" aria-label="Open menu" className={`${iconBtn} lg:hidden`}>
                <Menu className="size-6" strokeWidth={1.4} />
              </button>
            </SheetTrigger>
            <SheetContent side="right" className="w-full max-w-sm border-border bg-background p-0">
              <div className="flex h-full flex-col overflow-y-auto px-6 pb-8 pt-16">
                <SheetTitle className="eyebrow">Menu</SheetTitle>
                <SheetDescription className="sr-only">Site navigation</SheetDescription>
                <nav aria-label="Mobile" className="mt-6 flex flex-col">
                  {links.map((l) => (
                    <SheetClose asChild key={l.to}>
                      <ContentLink
                        href={l.href}
                        className="flex min-h-14 items-center gap-3 border-b border-border font-display text-3xl text-cream transition-colors hover:text-copper data-[status=active]:text-copper"
                      >
                        {l.label}
                        {l.to === "/offers" && hasOffer ? <span className="glow-dot" aria-label="Offers running now" /> : null}
                      </ContentLink>
                    </SheetClose>
                  ))}
                </nav>
                <div className="mt-auto flex flex-col gap-3 pt-10">
                  <SocialLinks className="flex justify-center gap-3" facebookUrl={settings.facebookUrl} instagramUrl={settings.instagramUrl} />
                  <SheetClose asChild>
                    <Link to="/cart" className="btn">
                      Bag ({count})
                    </Link>
                  </SheetClose>
                  <SheetClose asChild>
                    <Link to="/admin" className="btn-ghost">
                      Admin
                    </Link>
                  </SheetClose>
                </div>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
