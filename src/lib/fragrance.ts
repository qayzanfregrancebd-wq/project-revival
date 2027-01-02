// The fragrance profile of one perfume, stored in products.fragrance. Shared by the admin editor and the product page.
import { imageLinkProblem, isStoredImagePath } from "./image-rules";

export const TIERS = [
  { key: "top", label: "Top Notes" },
  { key: "middle", label: "Middle Notes" },
  { key: "base", label: "Base Notes" },
] as const;
export const SEASONS = [
  { key: "winter", label: "Winter" },
  { key: "spring", label: "Spring" },
  { key: "summer", label: "Summer" },
  { key: "fall", label: "Fall" },
] as const;
export const TIMES = [
  { key: "day", label: "Day" },
  { key: "night", label: "Night" },
] as const;
export const LEVELS = {
  longevity: ["Very Weak", "Weak", "Moderate", "Long Lasting", "Eternal"],
  sillage: ["Intimate", "Moderate", "Strong", "Enormous"],
} as const;

export type Tier = (typeof TIERS)[number]["key"];
export type WearKey = (typeof SEASONS)[number]["key"] | (typeof TIMES)[number]["key"];
export type PerformanceKey = keyof typeof LEVELS;
export interface Accord {
  name: string;
  color: string;
  strength: number | null;
}
export interface Note {
  name: string;
  image: string;
}
export interface Wear {
  enabled: boolean;
  value: number | null;
}
export interface Performance {
  enabled: boolean;
  /** Index into LEVELS, or null while not chosen. */
  level: number | null;
  /** Optional percentage for each level; the shop's own assessment, not customer votes. */
  spread: (number | null)[];
}
export interface Fragrance {
  accords: Accord[];
  notes: Record<Tier, Note[]>;
  wear: Record<WearKey, Wear>;
  longevity: Performance;
  sillage: Performance;
}

const obj = (v: unknown): Record<string, unknown> =>
  v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const text = (v: unknown) => (typeof v === "string" ? v : "");
export const percent = (v: unknown): number | null =>
  typeof v === "number" && Number.isFinite(v) ? Math.min(100, Math.max(0, Math.round(v))) : null;

/** Why a picture address cannot be saved, or null. Blob and data addresses are temporary, so they are refused. */
export function pictureProblem(url: string): string | null {
  const value = url.trim();
  if (!value) return null;
  if (value.startsWith("/api/media/"))
    return isStoredImagePath(value.slice("/api/media/".length))
      ? null
      : "This library address is not valid.";
  return imageLinkProblem(value);
}

/** Reads whatever is stored (or nothing) into a complete, safe profile. */
export function parseFragrance(raw: unknown): Fragrance {
  const r = obj(raw);
  const notes = obj(r["notes"]);
  const wear = obj(r["wear"]);
  const tier = (key: Tier): Note[] =>
    list(notes[key]).map((n) => ({ name: text(obj(n)["name"]), image: text(obj(n)["image"]) }));
  const performance = (key: PerformanceKey): Performance => {
    const p = obj(r[key]);
    const level = p["level"];
    return {
      enabled: p["enabled"] !== false,
      level:
        typeof level === "number" &&
        Number.isInteger(level) &&
        level >= 0 &&
        level < LEVELS[key].length
          ? level
          : null,
      spread: LEVELS[key].map((_, i) => percent(list(p["spread"])[i])),
    };
  };
  return {
    accords: list(r["accords"]).map((a) => {
      const color = text(obj(a)["color"]);
      return {
        name: text(obj(a)["name"]),
        color: /^#[0-9a-f]{6}$/i.test(color) ? color : "#a9825a",
        strength: percent(obj(a)["strength"]),
      };
    }),
    notes: { top: tier("top"), middle: tier("middle"), base: tier("base") },
    wear: Object.fromEntries(
      [...SEASONS, ...TIMES].map(({ key }) => [
        key,
        { enabled: obj(wear[key])["enabled"] === true, value: percent(obj(wear[key])["value"]) },
      ]),
    ) as Fragrance["wear"],
    longevity: performance("longevity"),
    sillage: performance("sillage"),
  };
}

/** Which parts have something real to show to shoppers. */
export function shownParts(f: Fragrance) {
  return {
    accords: f.accords.some((a) => a.name.trim() && a.strength !== null),
    notes: TIERS.some((t) => f.notes[t.key].some((n) => n.name.trim())),
    wear: [...SEASONS, ...TIMES].some(
      ({ key }) => f.wear[key].enabled && f.wear[key].value !== null,
    ),
    longevity: f.longevity.enabled && f.longevity.level !== null,
    sillage: f.sillage.enabled && f.sillage.level !== null,
  };
}
export const hasProfile = (f: Fragrance) => Object.values(shownParts(f)).some(Boolean);

const untouched = (p: Performance) =>
  p.enabled && p.level === null && p.spread.every((s) => s === null);
/** Nothing entered at all: stored as an empty object. */
export const isBlank = (f: Fragrance) =>
  f.accords.length === 0 &&
  TIERS.every((t) => f.notes[t.key].length === 0) &&
  Object.values(f.wear).every((w) => !w.enabled && w.value === null) &&
  untouched(f.longevity) &&
  untouched(f.sillage);

/** What stops this profile from being saved, in words for the admin. */
export function fragranceProblem(f: Fragrance): string | null {
  for (const a of f.accords) {
    if (!a.name.trim()) return "Main Accords: every accord needs a name (or delete the empty row).";
    if (a.strength === null) return `Main Accords: set a strength for ${a.name.trim()}.`;
  }
  for (const t of TIERS)
    for (const n of f.notes[t.key]) {
      if (!n.name.trim()) return `${t.label}: every ingredient needs a name (or delete it).`;
      if (pictureProblem(n.image))
        return `${t.label}: the picture address for ${n.name.trim()} is not valid.`;
    }
  for (const { key, label } of [...SEASONS, ...TIMES])
    if (f.wear[key].enabled && f.wear[key].value === null)
      return `When To Wear: set a percentage for ${label}, or switch it off.`;
  return null;
}

/** Trimmed copy for the database. */
export function cleanFragrance(f: Fragrance): Fragrance | Record<string, never> {
  if (isBlank(f)) return {};
  const tier = (t: Tier) => f.notes[t].map((n) => ({ name: n.name.trim(), image: n.image.trim() }));
  return {
    ...f,
    accords: f.accords.map((a) => ({ ...a, name: a.name.trim() })),
    notes: { top: tier("top"), middle: tier("middle"), base: tier("base") },
  };
}

/** A new list with the item at `from` moved to `to`. */
export function moved<T>(items: T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= items.length || to >= items.length) return items;
  const next = [...items];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}
