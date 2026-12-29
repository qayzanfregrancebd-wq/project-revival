import { useEffect, useState } from "react";
import { timeLeft } from "@/lib/countdown";

const pad = (n: number) => String(n).padStart(2, "0");

/** Fixed locale and time zone so the server and the browser print the same date. */
export const formatEndDate = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Dhaka" }).format(new Date(iso));

/**
 * End date and live time left on an offer. The numbers come from the visitor's clock, so they fade in once the
 * browser has them, and the whole block disappears when the offer has ended.
 */
export function Countdown({ endsAt }: { endsAt: string }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [endsAt]);

  if (Number.isNaN(Date.parse(endsAt))) return null;
  const left = now === null ? null : timeLeft(endsAt, now);
  if (now !== null && !left) return null;

  const parts = [
    { v: left?.days, l: "Days" },
    { v: left?.hours, l: "Hours" },
    { v: left?.minutes, l: "Min" },
    { v: left?.seconds, l: "Sec" },
  ];
  return (
    <div data-testid="countdown">
      <p className="text-[0.68rem] uppercase tracking-[0.22em] text-muted-foreground">Ends {formatEndDate(endsAt)}</p>
      <div
        role="timer"
        aria-label="Time left on this offer"
        className={`mt-3 grid grid-cols-4 divide-x divide-border transition-opacity duration-500 ${left ? "opacity-100" : "opacity-0"}`}
      >
        {parts.map((p) => (
          <div key={p.l} className="px-1 text-center first:pl-0 last:pr-0">
            <span className="block font-price text-[clamp(1.25rem,1.1rem+0.5vw,1.6rem)] font-normal leading-none text-cream tabular-nums">{p.v === undefined ? "00" : pad(p.v)}</span>
            <span className="mt-1.5 block text-[0.62rem] uppercase tracking-[0.2em] text-champagne/80">{p.l}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
