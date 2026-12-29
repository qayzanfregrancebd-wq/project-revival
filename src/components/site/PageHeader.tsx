import type { CSSProperties, ReactNode } from "react";

export function PageHeader({ eyebrow, title, children }: { eyebrow: string; title: string; children?: ReactNode }) {
  return (
    <header className="relative overflow-hidden border-b border-border pb-[clamp(2rem,4vw,3.5rem)] pt-[clamp(6.5rem,10vw,10rem)]">
      <div className="smoke right-[-5%] top-[-20%] h-[140%] w-[45%]" />
      <div className="wrap relative text-center">
        <p className="eyebrow" data-reveal>
          {eyebrow}
        </p>
        <h1 className="mt-3 text-[clamp(2.6rem,1.6rem+4.4vw,6rem)] uppercase text-copper">
          <span className="line-mask">
            <span className="block" data-reveal="line" style={{ "--d": "0.1s" } as CSSProperties}>
              {title}
            </span>
          </span>
        </h1>
        {children ? (
          <div className="mx-auto mt-4 max-w-xl text-[clamp(0.95rem,0.9rem+0.25vw,1.1rem)] text-cream/80" data-reveal style={{ "--d": "0.2s" } as CSSProperties}>
            {children}
          </div>
        ) : null}
      </div>
    </header>
  );
}

/** Product grid: 2 columns on phones, 3 on tablets, 4 on desktop. */
export function ProductGrid({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 lg:gap-6">{children}</div>;
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="mx-auto max-w-md border border-dashed border-border px-6 py-14 text-center" data-reveal data-testid="empty-state">
      <h2 className="text-3xl text-cream">{title}</h2>
      {children ? <div className="mt-3 text-sm text-muted-foreground">{children}</div> : null}
    </div>
  );
}

export const meta = (title: string, description: string) => [
  { title },
  { name: "description", content: description },
  { property: "og:title", content: title },
  { property: "og:description", content: description },
  { property: "og:type", content: "website" },
  { name: "twitter:card", content: "summary_large_image" },
];
