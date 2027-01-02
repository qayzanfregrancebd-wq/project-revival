import { ArrowDown, ArrowUp, GripVertical, Trash2 } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import { FragranceProfile } from "@/components/site/FragranceProfile";
import {
  LEVELS,
  moved,
  parseFragrance,
  cleanFragrance,
  hasProfile,
  percent,
  pictureProblem,
  SEASONS,
  TIERS,
  TIMES,
  type Accord,
  type Fragrance,
  type Note,
  type PerformanceKey,
  type Tier,
} from "@/lib/fragrance";
import { uploadImage } from "@/lib/media";
import { MediaPicker } from "./MediaLibrary";

/** Takes a function so that two uploads finishing at once cannot overwrite each other. */
export type ChangeFragrance = (update: (current: Fragrance) => Fragrance) => void;

const small =
  "min-h-11 border border-border px-3 text-[0.65rem] uppercase tracking-[0.12em] text-muted-foreground hover:border-copper hover:text-copper disabled:opacity-40";
const icon =
  "grid size-11 shrink-0 place-items-center border border-border text-muted-foreground hover:border-copper hover:text-copper disabled:opacity-30";
const input = "field min-w-0";
const toNumber = (v: string) => (v.trim() === "" ? null : percent(Number(v.replace(/\D/g, ""))));

function Panel({
  title,
  summary,
  children,
}: {
  title: string;
  summary: string;
  children: ReactNode;
}) {
  return (
    <details className="min-w-0 border border-border">
      <summary className="flex min-h-12 cursor-pointer items-center justify-between gap-3 px-3 text-sm text-cream">
        <span>{title}</span>
        <span className="text-xs text-muted-foreground">{summary}</span>
      </summary>
      <div className="grid min-w-0 gap-3 border-t border-border p-3">{children}</div>
    </details>
  );
}

function Order({
  label,
  index,
  count,
  onMove,
  onDelete,
}: {
  label: string;
  index: number;
  count: number;
  onMove: (to: number) => void;
  onDelete: () => void;
}) {
  return (
    <div className="flex gap-1">
      <button
        type="button"
        className={icon}
        aria-label={`Move ${label} up`}
        disabled={index === 0}
        onClick={() => onMove(index - 1)}
      >
        <ArrowUp className="size-4" />
      </button>
      <button
        type="button"
        className={icon}
        aria-label={`Move ${label} down`}
        disabled={index === count - 1}
        onClick={() => onMove(index + 1)}
      >
        <ArrowDown className="size-4" />
      </button>
      <button type="button" className={icon} aria-label={`Delete ${label}`} onClick={onDelete}>
        <Trash2 className="size-4" />
      </button>
    </div>
  );
}

function AccordsManager({
  accords,
  onChange,
}: {
  accords: Accord[];
  onChange: (update: (a: Accord[]) => Accord[]) => void;
}) {
  const patch = (i: number, p: Partial<Accord>) =>
    onChange((all) => all.map((a, j) => (j === i ? { ...a, ...p } : a)));
  return (
    <>
      {accords.map((a, i) => {
        const label = `accord ${i + 1}`;
        return (
          <div key={i} className="grid min-w-0 gap-2 border-b border-border pb-3">
            <div className="grid grid-cols-[3.5rem_minmax(0,1fr)_5rem] gap-2">
              <input
                type="color"
                aria-label={`Colour of ${label}`}
                value={a.color}
                onChange={(e) => patch(i, { color: e.target.value })}
                className="h-full min-h-11 w-full cursor-pointer border border-border bg-transparent p-1"
              />
              <input
                aria-label={`Name of ${label}`}
                placeholder="Accord name"
                maxLength={40}
                className={input}
                value={a.name}
                onChange={(e) => patch(i, { name: e.target.value })}
              />
              <input
                aria-label={`Strength of ${label} in percent`}
                placeholder="%"
                inputMode="numeric"
                maxLength={3}
                className={input}
                value={a.strength ?? ""}
                onChange={(e) => patch(i, { strength: toNumber(e.target.value) })}
              />
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <span className="h-2 min-w-24 flex-1 bg-secondary">
                <span
                  className="block h-full"
                  style={{ width: `${a.strength ?? 0}%`, backgroundColor: a.color }}
                />
              </span>
              <Order
                label={label}
                index={i}
                count={accords.length}
                onMove={(to) => onChange((all) => moved(all, i, to))}
                onDelete={() => onChange((all) => all.filter((_, j) => j !== i))}
              />
            </div>
          </div>
        );
      })}
      <button
        type="button"
        className="btn-ghost justify-self-start"
        disabled={accords.length >= 20}
        onClick={() => onChange((all) => [...all, { name: "", color: "#a9825a", strength: null }])}
      >
        Add accord
      </button>
    </>
  );
}

function NotesManager({
  tier,
  label,
  notes,
  onChange,
  onBusy,
}: {
  tier: Tier;
  label: string;
  notes: Note[];
  onChange: (update: (n: Note[]) => Note[]) => void;
  onBusy: (change: number) => void;
}) {
  // Stable identities, so a finished upload lands on its own ingredient even after reordering or deleting.
  const ids = useRef(new WeakMap<Note, string>());
  const idOf = (n: Note) =>
    ids.current.get(n) ?? (ids.current.set(n, crypto.randomUUID()), ids.current.get(n)!);
  const [busy, setBusy] = useState<Record<string, boolean>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failed, setFailed] = useState<Record<string, string>>({});
  const [picking, setPicking] = useState<string | null>(null);
  const [dragging, setDragging] = useState<number | null>(null);

  const patch = (id: string, p: Partial<Note>) =>
    onChange((all) =>
      all.map((n) => {
        if (idOf(n) !== id) return n;
        const next = { ...n, ...p };
        ids.current.set(next, id);
        return next;
      }),
    );

  const upload = async (id: string, file: File) => {
    setBusy((b) => ({ ...b, [id]: true }));
    setErrors((e) => ({ ...e, [id]: "" }));
    onBusy(1);
    try {
      const done = await uploadImage(file, "Notes");
      patch(id, { image: done.url });
    } catch (e) {
      setErrors((all) => ({ ...all, [id]: e instanceof Error ? e.message : "The upload failed." }));
    } finally {
      setBusy((b) => ({ ...b, [id]: false }));
      onBusy(-1);
    }
  };

  return (
    <>
      {notes.length > 1 ? (
        <p className="text-xs text-muted-foreground">
          Drag a card by its handle, or use the arrows, to change the order.
        </p>
      ) : null}
      {notes.map((n, i) => {
        const id = idOf(n);
        const name = `${tier} note ${i + 1}`;
        const problem = pictureProblem(n.image);
        return (
          <div
            key={id}
            data-testid={`${tier}-note`}
            onDragOver={(e) => dragging !== null && e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              if (dragging !== null) onChange((all) => moved(all, dragging, i));
              setDragging(null);
            }}
            className={`grid min-w-0 gap-2 border p-2 sm:grid-cols-[6rem_minmax(0,1fr)] ${dragging === i ? "border-copper opacity-60" : "border-border"}`}
          >
            <div className="relative grid aspect-[4/5] w-24 place-items-center overflow-hidden bg-secondary text-center text-[0.65rem] text-muted-foreground">
              {n.image && !problem && failed[id] !== n.image ? (
                <img
                  src={n.image.trim()}
                  alt={`Preview of ${name}`}
                  onError={() => setFailed((f) => ({ ...f, [id]: n.image }))}
                  className="absolute inset-0 size-full object-cover"
                />
              ) : (
                <span className="px-1">{n.image ? "Picture cannot load" : "No picture"}</span>
              )}
            </div>
            <div className="grid min-w-0 content-start gap-2">
              <div className="flex gap-1">
                <span
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer?.setData("text/plain", id);
                    setDragging(i);
                  }}
                  onDragEnd={() => setDragging(null)}
                  title="Drag to reorder"
                  className="hidden w-6 shrink-0 cursor-grab place-items-center text-muted-foreground sm:grid"
                >
                  <GripVertical className="size-4" />
                </span>
                <input
                  aria-label={`Name of ${name}`}
                  placeholder="Ingredient name"
                  maxLength={40}
                  className={`${input} flex-1`}
                  value={n.name}
                  onChange={(e) => patch(id, { name: e.target.value })}
                />
              </div>
              <input
                aria-label={`Image URL of ${name}`}
                type="text"
                inputMode="url"
                placeholder="https://… image address"
                maxLength={600}
                className={input}
                value={n.image}
                onChange={(e) => patch(id, { image: e.target.value })}
              />
              {problem ? (
                <p role="alert" className="text-xs text-destructive">
                  {problem}
                </p>
              ) : null}
              {!problem && n.image && failed[id] === n.image ? (
                <p role="alert" className="text-xs text-destructive">
                  This picture could not load. Use a direct image address, or upload the file.
                </p>
              ) : null}
              {errors[id] ? (
                <p role="alert" className="text-xs text-destructive">
                  {errors[id]}
                </p>
              ) : null}
              <div className="flex flex-wrap gap-1">
                <label
                  className={`${small} grid cursor-pointer place-items-center has-focus-visible:outline-2 has-focus-visible:outline-copper`}
                >
                  {busy[id] ? "Uploading…" : n.image ? "Replace by upload" : "Upload"}
                  <input
                    type="file"
                    aria-label={`Upload picture for ${name}`}
                    accept="image/jpeg,image/png,image/webp"
                    className="sr-only"
                    disabled={busy[id]}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = "";
                      if (file) void upload(id, file);
                    }}
                  />
                </label>
                <button type="button" className={small} onClick={() => setPicking(id)}>
                  Library
                </button>
                {n.image ? (
                  <button type="button" className={small} onClick={() => patch(id, { image: "" })}>
                    Remove picture
                  </button>
                ) : null}
                <Order
                  label={name}
                  index={i}
                  count={notes.length}
                  onMove={(to) => onChange((all) => moved(all, i, to))}
                  onDelete={() => onChange((all) => all.filter((x) => idOf(x) !== id))}
                />
              </div>
            </div>
          </div>
        );
      })}
      <button
        type="button"
        className="btn-ghost justify-self-start"
        disabled={notes.length >= 20}
        onClick={() => onChange((all) => [...all, { name: "", image: "" }])}
      >
        Add ingredient to {label}
      </button>
      <MediaPicker
        open={picking !== null}
        onClose={() => setPicking(null)}
        onPick={(m) => picking && patch(picking, { image: m.url })}
      />
    </>
  );
}

function PerformanceManager({
  kind,
  value,
  onChange,
}: {
  kind: PerformanceKey;
  value: Fragrance["longevity"];
  onChange: (p: Fragrance["longevity"]) => void;
}) {
  const name = kind === "longevity" ? "Longevity" : "Sillage";
  return (
    <>
      <label className="flex min-h-11 items-center gap-3 text-sm text-cream">
        <input
          type="checkbox"
          className="size-5 accent-copper"
          checked={value.enabled}
          onChange={(e) => onChange({ ...value, enabled: e.target.checked })}
        />
        Show {name} on the website
      </label>
      <label className="grid gap-1.5 text-xs text-muted-foreground">
        {name} rating
        <select
          aria-label={`${name} rating`}
          className={`${input} bg-card text-cream`}
          value={value.level ?? ""}
          onChange={(e) =>
            onChange({ ...value, level: e.target.value === "" ? null : Number(e.target.value) })
          }
        >
          <option value="">Not set</option>
          {LEVELS[kind].map((l, i) => (
            <option key={l} value={i}>
              {l}
            </option>
          ))}
        </select>
      </label>
      <p className="text-xs text-muted-foreground">
        Optional percentages for each level. They are shown as your own assessment, so do not enter
        made-up customer votes.
      </p>
      {LEVELS[kind].map((l, i) => (
        <label
          key={l}
          className="grid grid-cols-[minmax(0,1fr)_5rem] items-center gap-2 text-sm text-muted-foreground"
        >
          {l}
          <input
            aria-label={`${name} ${l} percent`}
            inputMode="numeric"
            maxLength={3}
            placeholder="%"
            className={input}
            value={value.spread[i] ?? ""}
            onChange={(e) =>
              onChange({
                ...value,
                spread: value.spread.map((s, j) => (j === i ? toNumber(e.target.value) : s)),
              })
            }
          />
        </label>
      ))}
    </>
  );
}

/** The seven fragrance managers inside New / Edit perfume. Nothing is stored until the perfume is saved. */
export function FragranceEditor({
  value,
  onChange,
  onBusy,
}: {
  value: Fragrance;
  onChange: ChangeFragrance;
  onBusy: (change: number) => void;
}) {
  const [preview, setPreview] = useState(false);
  const count = (n: number) => (n === 0 ? "Empty" : `${n} added`);
  const shown = parseFragrance(cleanFragrance(value));
  const wearOn = Object.values(value.wear).filter((w) => w.enabled).length;

  return (
    <div className="grid min-w-0 gap-2">
      <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">Fragrance profile</p>
      <Panel title="Main Accords" summary={count(value.accords.length)}>
        <AccordsManager
          accords={value.accords}
          onChange={(update) => onChange((f) => ({ ...f, accords: update(f.accords) }))}
        />
      </Panel>
      {TIERS.map((t) => (
        <Panel key={t.key} title={t.label} summary={count(value.notes[t.key].length)}>
          <NotesManager
            tier={t.key}
            label={t.label}
            notes={value.notes[t.key]}
            onBusy={onBusy}
            onChange={(update) =>
              onChange((f) => ({ ...f, notes: { ...f.notes, [t.key]: update(f.notes[t.key]) } }))
            }
          />
        </Panel>
      ))}
      <Panel title="When To Wear" summary={wearOn === 0 ? "Empty" : `${wearOn} on`}>
        {[...SEASONS, ...TIMES].map(({ key, label }) => {
          const w = value.wear[key];
          const set = (p: Partial<typeof w>) =>
            onChange((f) => ({ ...f, wear: { ...f.wear, [key]: { ...f.wear[key], ...p } } }));
          return (
            <div key={key} className="grid grid-cols-[minmax(0,1fr)_5rem] items-center gap-2">
              <label className="flex min-h-11 items-center gap-3 text-sm text-cream">
                <input
                  type="checkbox"
                  className="size-5 accent-copper"
                  checked={w.enabled}
                  onChange={(e) => set({ enabled: e.target.checked })}
                />
                {label}
              </label>
              <input
                aria-label={`${label} percent`}
                inputMode="numeric"
                maxLength={3}
                placeholder="%"
                className={input}
                value={w.value ?? ""}
                onChange={(e) => set({ value: toNumber(e.target.value) })}
              />
            </div>
          );
        })}
      </Panel>
      {(["longevity", "sillage"] as const).map((kind) => (
        <Panel
          key={kind}
          title={kind === "longevity" ? "Longevity" : "Sillage"}
          summary={value[kind].level === null ? "Empty" : LEVELS[kind][value[kind].level!]!}
        >
          <PerformanceManager
            kind={kind}
            value={value[kind]}
            onChange={(p) => onChange((f) => ({ ...f, [kind]: p }))}
          />
        </Panel>
      ))}
      <button
        type="button"
        className="btn-ghost justify-self-start"
        aria-expanded={preview}
        onClick={() => setPreview((p) => !p)}
      >
        {preview ? "Hide preview" : "Preview fragrance profile"}
      </button>
      {preview ? (
        <div className="min-w-0 border border-border bg-background p-3">
          {hasProfile(shown) ? (
            <FragranceProfile profile={shown} />
          ) : (
            <p className="text-sm text-muted-foreground">Nothing to preview yet.</p>
          )}
        </div>
      ) : null}
    </div>
  );
}
