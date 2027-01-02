import { Flower2, Leaf, Moon, Snowflake, Sun, Sunrise, type LucideIcon } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  LEVELS,
  SEASONS,
  shownParts,
  TIERS,
  TIMES,
  type Fragrance,
  type Performance,
  type PerformanceKey,
  type WearKey,
} from "@/lib/fragrance";

const ICONS: Record<WearKey, LucideIcon> = {
  winter: Snowflake,
  spring: Flower2,
  summer: Sun,
  fall: Leaf,
  day: Sunrise,
  night: Moon,
};
const EASE = "duration-1000 ease-[cubic-bezier(0.22,0.8,0.3,1)] motion-reduce:transition-none";

/** True once the element has been scrolled to, so bars and rings can draw themselves. */
function useSeen<T extends Element>() {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return setSeen(true);
    const io = new IntersectionObserver(
      ([e]) => e?.isIntersecting && (setSeen(true), io.disconnect()),
      { threshold: 0.15 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return [ref, seen] as const;
}

function Part({
  number,
  title,
  children,
}: {
  number: string;
  title: string;
  children: (seen: boolean) => ReactNode;
}) {
  const [ref, seen] = useSeen<HTMLElement>();
  return (
    <section
      ref={ref}
      aria-label={title}
      className="border-t border-border py-[clamp(2.5rem,5vw,4.5rem)]"
    >
      <header className="mb-8 flex items-baseline gap-4">
        <span aria-hidden="true" className="font-display text-lg italic text-copper/70">
          {number}
        </span>
        <h3 className="font-display text-[clamp(1.8rem,1.4rem+1.4vw,2.75rem)] text-cream">
          {title}
        </h3>
      </header>
      {children(seen)}
    </section>
  );
}

/** The ingredient photograph, or its initial on a quiet ground when there is none or it cannot load. */
function NotePicture({ name, src }: { name: string; src: string }) {
  const ref = useRef<HTMLImageElement>(null);
  const [failed, setFailed] = useState("");
  // A picture can fail before React is listening to it.
  useEffect(() => {
    const img = ref.current;
    if (img?.complete && img.naturalWidth === 0 && img.getAttribute("src")) setFailed(src);
  }, [src]);
  return (
    <div className="relative aspect-[4/5] overflow-hidden bg-secondary">
      {src && failed !== src ? (
        <img
          ref={ref}
          src={src}
          alt=""
          loading="lazy"
          onError={() => setFailed(src)}
          className="absolute inset-0 size-full object-cover transition-transform duration-700 group-hover:scale-105 motion-reduce:transition-none"
        />
      ) : (
        <span
          aria-hidden="true"
          className="absolute inset-0 grid place-items-center font-display text-5xl italic text-copper/50"
        >
          {name.trim().charAt(0).toUpperCase()}
        </span>
      )}
    </div>
  );
}

function Ring({
  value,
  icon: Icon,
  label,
  seen,
}: {
  value: number;
  icon: LucideIcon;
  label: string;
  seen: boolean;
}) {
  const strong = value >= 60;
  return (
    <li className="group grid justify-items-center gap-2 px-2 py-3 text-center">
      <span className="relative grid size-20 place-items-center">
        <svg viewBox="0 0 80 80" aria-hidden="true" className="absolute inset-0 -rotate-90">
          <circle
            cx="40"
            cy="40"
            r="37"
            fill="none"
            stroke="currentColor"
            strokeWidth="1"
            className="text-border"
          />
          <circle
            cx="40"
            cy="40"
            r="37"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            pathLength="100"
            strokeDasharray="100"
            style={{ strokeDashoffset: seen ? 100 - value : 100 }}
            className={`transition-[stroke-dashoffset] ${EASE} ${strong ? "text-copper" : "text-copper/45"}`}
          />
        </svg>
        <Icon
          strokeWidth={1}
          className={`size-7 transition-transform duration-500 group-hover:scale-110 ${strong ? "text-copper" : "text-muted-foreground"}`}
        />
      </span>
      <span
        className={`text-xs uppercase tracking-[0.22em] ${strong ? "text-cream" : "text-muted-foreground"}`}
      >
        {label}
      </span>
      <span className="font-display text-2xl tabular-nums text-cream">{value}%</span>
    </li>
  );
}

function Measure({ kind, data, seen }: { kind: PerformanceKey; data: Performance; seen: boolean }) {
  const levels = LEVELS[kind];
  const level = data.level ?? 0;
  const hasSpread = data.spread.some((s) => s !== null);
  return (
    <div data-testid={kind} className="min-w-0">
      <p className="eyebrow">{kind === "longevity" ? "Longevity" : "Sillage"}</p>
      <p className="mt-2 font-display text-4xl italic text-cream">{levels[level]}</p>
      {kind === "longevity" ? (
        // Longevity: steps that climb, like hours passing.
        <div aria-hidden="true" className="mt-6 flex h-24 items-end gap-1.5">
          {levels.map((name, i) => (
            <span
              key={name}
              style={{
                height: `${((i + 1) / levels.length) * 100}%`,
                transitionDelay: `${i * 90}ms`,
                scale: seen ? "1 1" : "1 0",
              }}
              className={`flex-1 origin-bottom transition-[scale] ${EASE} ${i <= level ? "bg-linear-to-t from-copper/35 to-copper" : "bg-secondary"}`}
            />
          ))}
        </div>
      ) : (
        // Sillage: the trail spreading out around you.
        <svg
          viewBox="0 0 200 96"
          aria-hidden="true"
          className="mt-6 h-24 w-full max-w-72 text-copper"
        >
          <circle cx="100" cy="96" r="5" fill="currentColor" />
          {levels.map((name, i) => (
            <path
              key={name}
              d={`M ${100 - (i + 1) * 22} 96 a ${(i + 1) * 22} ${(i + 1) * 22} 0 0 1 ${(i + 1) * 44} 0`}
              fill="none"
              stroke="currentColor"
              strokeWidth={i <= level ? 2 : 1}
              strokeDasharray={i <= level ? undefined : "2 5"}
              style={{
                opacity: seen ? (i <= level ? 1 - i * 0.16 : 0.25) : 0,
                transitionDelay: `${i * 140}ms`,
              }}
              className={`transition-opacity ${EASE}`}
            />
          ))}
        </svg>
      )}
      <ol className="mt-4 grid gap-1.5 text-xs">
        {levels.map((name, i) => (
          <li
            key={name}
            aria-current={i === level ? "true" : undefined}
            className={`flex justify-between gap-3 border-b border-border/60 pb-1.5 ${i === level ? "text-copper" : "text-muted-foreground"}`}
          >
            <span>{name}</span>
            {hasSpread && data.spread[i] !== null ? (
              <span className="tabular-nums">{data.spread[i]}%</span>
            ) : null}
          </li>
        ))}
      </ol>
    </div>
  );
}

/** Main accords, note pyramid, when to wear and performance. Parts without real data are left out. */
export function FragranceProfile({ profile }: { profile: Fragrance }) {
  const show = shownParts(profile);
  if (!Object.values(show).some(Boolean)) return null;
  let n = 0;
  const next = () => ["I", "II", "III", "IV"][n++]!;

  return (
    <div data-testid="fragrance-profile" className="min-w-0">
      <p className="eyebrow pb-4 text-center">Fragrance Profile</p>

      {show.accords ? (
        <Part number={next()} title="Main Accords">
          {(seen) => (
            <ul className="mx-auto grid max-w-3xl gap-4">
              {profile.accords
                .filter((a) => a.name.trim() && a.strength !== null)
                .map((a, i) => (
                  <li key={`${a.name}-${i}`} className="group">
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="min-w-0 break-words font-display text-xl text-cream">
                        {a.name}
                      </span>
                      <span className="text-xs tabular-nums text-muted-foreground group-hover:text-copper">
                        {a.strength}%
                      </span>
                    </div>
                    <div className="mt-1.5 h-2.5 bg-secondary/60">
                      <span
                        style={{
                          width: `${a.strength}%`,
                          backgroundColor: a.color,
                          scale: seen ? "1 1" : "0 1",
                          transitionDelay: `${i * 80}ms`,
                        }}
                        className={`block h-full origin-left transition-[scale,filter] group-hover:brightness-125 ${EASE}`}
                      />
                    </div>
                  </li>
                ))}
            </ul>
          )}
        </Part>
      ) : null}

      {show.notes ? (
        <Part number={next()} title="Fragrance Notes">
          {() => (
            <div className="grid gap-10">
              {TIERS.filter((t) => profile.notes[t.key].some((x) => x.name.trim())).map((t) => (
                <div key={t.key}>
                  <p className="eyebrow flex items-center gap-4 before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">
                    {t.label}
                  </p>
                  {/* Each tier is allowed to grow wider than the one above it: the pyramid. */}
                  <ul
                    className={`mx-auto mt-5 flex flex-wrap justify-center gap-x-3 gap-y-5 sm:gap-x-5 ${t.key === "top" ? "max-w-xl" : t.key === "middle" ? "max-w-3xl" : "max-w-5xl"}`}
                  >
                    {profile.notes[t.key]
                      .filter((x) => x.name.trim())
                      .map((note, i) => (
                        <li
                          key={`${note.name}-${i}`}
                          className="group w-[calc(33.333%-0.5rem)] sm:w-36"
                        >
                          <NotePicture name={note.name} src={note.image} />
                          <p className="mt-2 break-words text-center font-display text-lg leading-tight text-cream">
                            {note.name}
                          </p>
                        </li>
                      ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </Part>
      ) : null}

      {show.wear ? (
        <Part number={next()} title="When To Wear">
          {(seen) => (
            <div className="grid gap-8 lg:grid-cols-[2fr_1fr] lg:divide-x lg:divide-border">
              {[SEASONS, TIMES].map((group, g) => {
                const on = group.filter(
                  ({ key }) => profile.wear[key].enabled && profile.wear[key].value !== null,
                );
                return on.length === 0 ? null : (
                  <ul
                    key={g}
                    className={`grid ${g === 0 ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-2"}`}
                  >
                    {on.map(({ key, label }) => (
                      <Ring
                        key={key}
                        value={profile.wear[key].value!}
                        icon={ICONS[key]}
                        label={label}
                        seen={seen}
                      />
                    ))}
                  </ul>
                );
              })}
            </div>
          )}
        </Part>
      ) : null}

      {show.longevity || show.sillage ? (
        <Part number={next()} title="Performance">
          {(seen) => (
            <div className="grid gap-12 md:grid-cols-2 md:gap-16">
              {show.longevity ? (
                <Measure kind="longevity" data={profile.longevity} seen={seen} />
              ) : null}
              {show.sillage ? <Measure kind="sillage" data={profile.sillage} seen={seen} /> : null}
            </div>
          )}
        </Part>
      ) : null}
    </div>
  );
}
