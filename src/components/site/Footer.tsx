import { useContent, ContentLink } from "@/hooks/use-website-content";
import { useMutation } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { useStore } from "@/hooks/use-store";
import { emailSchema } from "@/lib/order-schema";
import { subscribeNewsletter } from "@/lib/storefront.functions";
import { Logo } from "./Logo";
import { SocialLinks } from "./SocialLinks";
import { whatsappLink } from "./whatsapp";

const QUICK = [
  { to: "/shop", label: "Shop" },
  { to: "/decants", label: "Decants" },
  { to: "/offers", label: "Offers" },
  { to: "/brands", label: "Brands" },
  { to: "/our-story", label: "Our Story" },
] as const;

export function Footer() {
  const c=useContent("footer");
  const { offers, settings } = useStore();
  const [email, setEmail] = useState("");
  const subscribe = useServerFn(subscribeNewsletter);
  const mutation = useMutation({
    mutationFn: (value: string) => subscribe({ data: { email: value } }),
    onSuccess: (res) => {
      if (res.ok) {
        toast.success("You're on the list.");
        setEmail("");
      } else toast.error("We could not save your email. Please try again.");
    },
    onError: () => toast.error("We could not save your email. Please try again."),
  });

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const parsed = emailSchema.safeParse({ email });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Enter a valid email");
      return;
    }
    mutation.mutate(parsed.data.email);
  };

  const linkCls = "inline-flex min-h-11 items-center text-sm text-muted-foreground transition-colors hover:text-copper sm:min-h-9";

  return (
    <footer className="relative overflow-hidden border-t border-border bg-background">
      <div className="wrap grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.3fr_0.8fr_0.8fr_1.6fr] lg:gap-12 lg:py-20">
        <div data-reveal>
          <Logo location="footer" className="h-20" />
          <p className="mt-5 text-sm text-muted-foreground">{c("description")}</p>
          <SocialLinks facebookUrl={settings.facebookUrl} instagramUrl={settings.instagramUrl} />
        </div>
        <nav aria-label="Quick links" data-reveal style={{ "--d": "0.1s" } as React.CSSProperties}>
          <h2 className="font-sans text-sm font-medium text-cream">{c("quick_title")}</h2>
          <ul className="mt-3 grid">
            {QUICK.map((l,i) => (
              <li key={l.to}>
                <ContentLink href={c(`nav_${i}_link`,l.to)} className={`${linkCls} gap-2`}>
                  {c(`nav_${i}_label`,l.label)}
                  {l.to === "/offers" && offers.length > 0 ? <span className="glow-dot" aria-label="Offers running now" /> : null}
                </ContentLink>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label="Customer care" data-reveal style={{ "--d": "0.2s" } as React.CSSProperties}>
          <h2 className="font-sans text-sm font-medium text-cream">{c("care_title")}</h2>
          <ul className="mt-3 grid">
            <li>
              <ContentLink href={c("contact_link")} className={linkCls}>
                {c("contact")}
              </ContentLink>
            </li>
            <li>
              <Link to="/cart" className={linkCls}>
                {c("bag")}
              </Link>
            </li>
            <li>
              <a href={whatsappLink(settings.whatsappNumber, "Hello Qayzan, I have a question.")} target="_blank" rel="noopener noreferrer" className={linkCls}>
                {c("whatsapp")}
              </a>
            </li>
          </ul>
        </nav>
        <div data-reveal style={{ "--d": "0.3s" } as React.CSSProperties}>
          <h2 className="font-sans text-sm font-medium text-cream">{c("newsletter_heading")}</h2>
          <p className="mt-3 text-sm text-muted-foreground">{c("newsletter_description")}</p>
          <form onSubmit={onSubmit} className="mt-5 flex max-w-md" noValidate>
            <label htmlFor="newsletter-email" className="sr-only">
              Your email address
            </label>
            <input
              id="newsletter-email"
              type="email"
              inputMode="email"
              autoComplete="email"
              maxLength={255}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Your email address"
              className="field rounded-r-none border-r-0"
            />
            <button type="submit" aria-label={c("newsletter_button")} disabled={mutation.isPending} className="grid w-12 shrink-0 place-items-center bg-copper text-background transition-opacity hover:opacity-85 disabled:opacity-50">
              <ArrowRight className="size-4" />
            </button>
          </form>
        </div>
      </div>

      <div className="overflow-hidden" aria-hidden="true">
        <p
          data-reveal
          className="select-none text-center font-display text-[clamp(4.5rem,23vw,24rem)] font-medium leading-[0.78] tracking-[0.02em] text-copper/15"
        >
          {c("wordmark")}
        </p>
      </div>

      <div className="wrap flex flex-col gap-2 border-t border-border py-5 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <p>{c("copyright").replace("{year}",String(new Date().getFullYear()))}</p>
        <p>{c("delivery")}</p>
      </div>
    </footer>
  );
}
