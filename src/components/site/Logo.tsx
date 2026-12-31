import { useContent } from "@/hooks/use-website-content";
import { useState } from "react";
import logo from "@/assets/qayzan-logo.png.asset.json";

/** The owner's logo file, never redrawn or stretched: height is set, width follows. The name is shown if the file cannot load. */
export function Logo({ className = "h-12", eager = false, location = "header" }: { className?: string; eager?: boolean; location?: string }) {
  const c = useContent(location);
  const url = c("logo") || logo.url;
  const [failed, setFailed] = useState(false);
  if (failed)
    return (
      <span className={`inline-flex items-center font-display text-2xl tracking-[0.2em] text-copper ${className}`}>{c("brand", "QAYZAN")}</span>
    );
  return (
    <img
      ref={(el) => {
        if (el && el.complete && el.naturalWidth === 0) setFailed(true);
      }}
      src={url}
      alt="Qayzan Fragrance"
      width={750}
      height={561}
      draggable={false}
      className={`w-auto ${className}`}
      onError={() => setFailed(true)}
      {...(eager ? {} : { loading: "lazy" as const })}
    />
  );
}
