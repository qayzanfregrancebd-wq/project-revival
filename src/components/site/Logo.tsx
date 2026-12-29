import { useState } from "react";
import logo from "@/assets/qayzan-logo.png.asset.json";

/** The owner's logo file, never redrawn or stretched: height is set, width follows. The name is shown if the file cannot load. */
export function Logo({ className = "h-12", eager = false }: { className?: string; eager?: boolean }) {
  const [failed, setFailed] = useState(false);
  if (failed)
    return (
      <span className={`inline-flex items-center font-display text-2xl tracking-[0.2em] text-copper ${className}`}>QAYZAN</span>
    );
  return (
    <img
      ref={(el) => {
        if (el && el.complete && el.naturalWidth === 0) setFailed(true);
      }}
      src={logo.url}
      alt="Qayzan Fragrance"
      width={568}
      height={417}
      draggable={false}
      className={`w-auto ${className}`}
      onError={() => setFailed(true)}
      {...(eager ? {} : { loading: "lazy" as const })}
    />
  );
}
