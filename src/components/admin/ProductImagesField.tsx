import { useRef, useState } from "react";
import { uploadImage } from "@/lib/media";
import { MediaPicker } from "./MediaLibrary";

export interface DraftImage {
  media_id: string | null;
  url: string;
}

/** Pictures of one perfume: upload from the computer, preview, pick the main one, replace or remove. The first picture is the main one. */
export function ProductImagesField({ images, onChange }: { images: DraftImage[]; onChange: (next: DraftImage[]) => void }) {
  const addRef = useRef<HTMLInputElement>(null);
  const replaceRef = useRef<HTMLInputElement>(null);
  const [replaceAt, setReplaceAt] = useState<number | null>(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [picking, setPicking] = useState(false);

  const upload = async (files: File[], at: number | null) => {
    if (files.length === 0) return;
    setError("");
    let next = images;
    const problems: string[] = [];
    for (const [i, file] of files.entries()) {
      setBusy(files.length > 1 ? `Uploading ${i + 1} of ${files.length}…` : "Uploading…");
      try {
        const done = await uploadImage(file, "Perfumes");
        next = at === null ? [...next, done] : next.map((x, j) => (j === at ? done : x));
        onChange(next);
      } catch (e) {
        problems.push(e instanceof Error ? e.message : "The upload failed.");
      }
    }
    setBusy("");
    setError(problems.join(" "));
  };
  const small = "min-h-9 border border-border px-2 text-[0.65rem] uppercase tracking-[0.12em] text-muted-foreground hover:border-copper hover:text-copper disabled:opacity-50";

  return (
    <fieldset className="min-w-0">
      <legend className="text-xs uppercase tracking-[0.16em] text-muted-foreground">Pictures</legend>
      <p className="mt-1 text-xs text-muted-foreground">JPG, PNG or WebP, up to 5 MB each. The main picture is shown in the shop.</p>
      {images.length > 0 ? (
        <ul className="mt-3 grid grid-cols-2 items-start gap-3 sm:grid-cols-3">
          {images.map((im, i) => (
            <li key={im.url} className="grid min-w-0 gap-2 border border-border p-2">
              <div className="relative aspect-square bg-secondary">
                <img src={im.url} alt={`Picture ${i + 1}`} className="absolute inset-0 size-full object-contain" loading="lazy" />
                {i === 0 ? <span className="absolute left-1 top-1 bg-copper px-1.5 py-0.5 text-[0.6rem] uppercase tracking-[0.14em] text-background">Main</span> : null}
              </div>
              <div className="flex flex-wrap gap-1">
                {i > 0 ? (
                  <button type="button" className={small} disabled={busy !== ""} aria-label={`Make picture ${i + 1} the main picture`} onClick={() => onChange([im, ...images.filter((_, j) => j !== i)])}>
                    Make main
                  </button>
                ) : null}
                <button
                  type="button"
                  className={small}
                  disabled={busy !== ""}
                  aria-label={`Replace picture ${i + 1}`}
                  onClick={() => {
                    setReplaceAt(i);
                    replaceRef.current?.click();
                  }}
                >
                  Replace
                </button>
                <button type="button" className={small} disabled={busy !== ""} aria-label={`Remove picture ${i + 1}`} onClick={() => onChange(images.filter((_, j) => j !== i))}>
                  Remove
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 border border-dashed border-border p-4 text-center text-sm text-muted-foreground">No pictures yet. A stand-in picture is shown in the shop until you upload one.</p>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button type="button" className="btn-ghost" disabled={busy !== ""} onClick={() => addRef.current?.click()}>
          Upload pictures
        </button>
        <button type="button" className="btn-ghost" disabled={busy !== ""} onClick={() => setPicking(true)}>
          Choose from library
        </button>
        {busy ? <span role="status" className="text-xs text-copper">{busy}</span> : null}
      </div>
      <input
        ref={addRef}
        type="file"
        aria-label="Upload pictures"
        accept="image/jpeg,image/png,image/webp"
        multiple
        className="sr-only"
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          e.target.value = "";
          void upload(files, null);
        }}
      />
      <input
        ref={replaceRef}
        type="file"
        aria-label="Replace picture"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []).slice(0, 1);
          e.target.value = "";
          void upload(files, replaceAt);
        }}
      />
      <MediaPicker
        open={picking}
        onClose={() => setPicking(false)}
        onPick={(m) => {
          if (images.some((x) => x.url === m.url)) setError("This picture is already on the perfume.");
          else onChange([...images, m]);
        }}
      />
      {error ? (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}
