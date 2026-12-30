import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useLocation,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { Toaster } from "@/components/ui/sonner";
import { Footer } from "@/components/site/Footer";
import { Navbar } from "@/components/site/Navbar";
import { Preloader } from "@/components/site/Preloader";
import { PromoPopup } from "@/components/site/PromoPopup";
import { RevealObserver, SmoothScroll } from "@/components/site/SiteEffects";
import { CartProvider } from "@/hooks/use-cart";
import { AuthSessionProvider } from "@lovable.dev/lovable-auth-js";
import { loadSession } from "@/integrations/auth/session";
import { lovable } from "@/integrations/lovable-client";
import { getStorefront } from "@/lib/storefront.functions";

function NotFoundComponent() {
  return (
    <div className="flex min-h-[80svh] items-center justify-center px-4 pt-24">
      <div className="max-w-md text-center">
        <p className="eyebrow">404</p>
        <h1 className="mt-4 text-5xl text-cream">Page not found</h1>
        <p className="mt-4 text-sm text-muted-foreground">The page you're looking for doesn't exist or has been moved.</p>
        <Link to="/" className="btn mt-8">
          Go home
        </Link>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-4xl text-cream">This page didn't load</h1>
        <p className="mt-3 text-sm text-muted-foreground">Something went wrong on our end. You can try refreshing or head back home.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="btn"
          >
            Try again
          </button>
          <a href="/" className="btn-ghost">
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  // Catalogue, live offers and delivery charges, shared by every page.
  headers: () => ({ "Cache-Control": "private, no-store" }),
  beforeLoad: async () => ({ session: await loadSession() }),
  loader: () => getStorefront(),
  staleTime: 60_000,
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { name: "theme-color", content: "#0d0806" },
      { title: "Qayzan Fragrance" },
      { name: "description", content: "Qayzan Fragrance: designer, niche and Middle Eastern perfumes and decants in Bangladesh, with Cash on Delivery." },
      { name: "author", content: "Qayzan Fragrance" },
      { property: "og:title", content: "Qayzan Fragrance" },
      { property: "og:description", content: "Designer, niche and Middle Eastern perfumes and decants in Bangladesh, with Cash on Delivery." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", type: "image/png", href: "/favicon.png" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400;1,500&family=Jost:wght@300;400;500&display=swap",
      },
      // Only the taka sign, which the body font does not include.
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;500&text=%E0%A7%B3&display=swap" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
        <noscript>
          <style>{`[data-reveal]{opacity:1!important;transform:none!important}.preloader,.mask-reveal::before{display:none!important}`}</style>
        </noscript>
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient, session } = Route.useRouteContext();
  const pathname = useLocation({ select: (l) => l.pathname });

  return (
    <QueryClientProvider client={queryClient}>
      <AuthSessionProvider client={lovable.auth} session={session}>
      <CartProvider>
        <Preloader />
        <SmoothScroll />
        <RevealObserver />
        <Navbar />
        <main key={pathname} className="page-enter min-h-[70svh]">
          {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
          <Outlet />
        </main>
        <Footer />
        <PromoPopup />
        <Toaster position="top-center" />
      </CartProvider>
      </AuthSessionProvider>
    </QueryClientProvider>
  );
}
