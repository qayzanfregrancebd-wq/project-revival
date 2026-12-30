import { useRef, useState } from "react";
import { imageLinkProblem } from "@/lib/image-rules";
import { uploadImage } from "@/lib/media";
import { MediaPicker } from "./MediaLibrary";

export interface DraftImage {
  media_id: string | null;
  url: string;
}

/** Pictures of one perfume: upload from the computer, preview, pick the main one, replace or remove. The first picture is the main one. */
export function ProductImagesField({
  images,
  onChange,
}: {
  images: DraftImage[];
  onChange: (next: DraftImage[]) => void;
}) {
  const addRef = useRef<HTMLInputElement>(null);
  const replaceRef = useRef<HTMLInputElement>(null);
  const [replaceAt, setReplaceAt] = useState<number | null>(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [picking, setPicking] = useState(false);
  const [tab, setTab] = useState<"upload" | "url">("upload");
  const [link, setLink] = useState("");
  // The address being previewed, and whether the picture behind it loads.
  const [preview, setPreview] = useState<{
    url: string;
    state: "loading" | "ok" | "failed";
  } | null>(null);
  const [swap, setSwap] = useState<string | null>(null);
  const linkRef = useRef<HTMLInputElement>(null);
  const swapAt = swap === null ? -1 : images.findIndex((x) => x.url === swap);

  const changeLink = (value: string) => {
    setLink(value);
    setError("");
    const url = value.trim();
    setPreview(url && !imageLinkProblem(url) ? { url, state: "loading" } : null);
  };
  const addLink = () => {
    if (!preview || preview.state !== "ok") return;
    if (images.some((x) => x.url === preview.url))
      return setError("This picture is already on the perfume.");
    const added = { media_id: null, url: preview.url };
    onChange(swapAt >= 0 ? images.map((x, j) => (j === swapAt ? added : x)) : [...images, added]);
    setSwap(null);
    changeLink("");
  };
  const tabStyle = (on: boolean) =>
    `min-h-10 border-b-2 px-3 text-xs uppercase tracking-[0.14em] ${on ? "border-copper text-copper" : "border-transparent text-muted-foreground hover:text-copper"}`;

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
  const small =
    "min-h-9 border border-border px-2 text-[0.65rem] uppercase tracking-[0.12em] text-muted-foreground hover:border-copper hover:text-copper disabled:opacity-50";

  return (
    <fieldset className="min-w-0">
      <legend className="text-xs uppercase tracking-[0.16em] text-muted-foreground">
        Pictures
      </legend>
      <p className="mt-1 text-xs text-muted-foreground">
        JPG, PNG or WebP, up to 5 MB each. The main picture is shown in the shop.
      </p>
      {images.length > 0 ? (
        <ul className="mt-3 grid grid-cols-2 items-start gap-3 sm:grid-cols-3">
          {images.map((im, i) => (
            <li key={im.url} className="grid min-w-0 gap-2 border border-border p-2">
              <div className="relative aspect-square bg-secondary">
                <img
                  src={im.url}
                  alt={`Picture ${i + 1}`}
                  className="absolute inset-0 size-full object-contain"
                  loading="lazy"
                />
                {i === 0 ? (
                  <span className="absolute left-1 top-1 bg-copper px-1.5 py-0.5 text-[0.6rem] uppercase tracking-[0.14em] text-background">
                    Main
                  </span>
                ) : null}
              </div>
              <div className="flex flex-wrap gap-1">
                {i > 0 ? (
                  <button
                    type="button"
                    className={small}
                    disabled={busy !== ""}
                    aria-label={`Make picture ${i + 1} the main picture`}
                    onClick={() => onChange([im, ...images.filter((_, j) => j !== i)])}
                  >
                    Make main
                  </button>
                ) : null}
                <button
                  type="button"
                  className={small}
                  disabled={busy !== ""}
                  aria-label={`Replace picture ${i + 1}`}
                  onClick={() => {
                    if (tab === "url") {
                      setSwap(im.url);
                      linkRef.current?.focus();
                      return;
                    }
                    setReplaceAt(i);
                    replaceRef.current?.click();
                  }}
                >
                  Replace
                </button>
                <button
                  type="button"
                  className={small}
                  disabled={busy !== ""}
                  aria-label={`Remove picture ${i + 1}`}
                  onClick={() => onChange(images.filter((_, j) => j !== i))}
                >
                  Remove
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 border border-dashed border-border p-4 text-center text-sm text-muted-foreground">
          No pictures yet. A stand-in picture is shown in the shop until you add one.
        </p>
      )}
      <div
        role="tablist"
        aria-label="Ways to add a picture"
        className="mt-4 flex flex-wrap border-b border-border"
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === "upload"}
          className={tabStyle(tab === "upload")}
          onClick={() => {
            setTab("upload");
            setSwap(null);
            setError("");
          }}
        >
          Upload from Computer
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "url"}
          className={tabStyle(tab === "url")}
          onClick={() => {
            setTab("url");
            setError("");
          }}
        >
          Add Image URL
        </button>
      </div>
      {tab === "url" ? (
        <div role="tabpanel" className="mt-3 grid gap-2">
          {swapAt >= 0 ? (
            <p className="text-xs text-copper">The next link replaces picture {swapAt + 1}.</p>
          ) : null}
          <input
            ref={linkRef}
            type="url"
            aria-label="Image URL"
            placeholder="https://example.com/perfume.jpg"
            className="min-h-10 w-full border border-border bg-transparent px-3 text-sm"
            value={link}
            onChange={(e) => changeLink(e.target.value)}
            onKeyDown={(e) => {
              // Enter adds the picture instead of saving the whole perfume.
              if (e.key === "Enter") {
                e.preventDefault();
                addLink();
              }
            }}
          />
          {link.trim() && !preview ? (
            <p role="alert" className="text-sm text-destructive">
              {imageLinkProblem(link.trim())}
            </p>
          ) : null}
          {preview ? (
            <>
              <img
                key={preview.url}
                src={preview.url}
                alt="Preview of the linked picture"
                className={
                  preview.state === "ok"
                    ? "size-32 border border-border bg-secondary object-contain"
                    : "sr-only"
                }
                onLoad={() => setPreview({ url: preview.url, state: "ok" })}
                onError={() => setPreview({ url: preview.url, state: "failed" })}
              />
              {preview.state === "loading" ? (
                <p role="status" className="text-xs text-copper">
                  Loading preview…
                </p>
              ) : null}
              {preview.state === "failed" ? (
                <p role="alert" className="text-sm text-destructive">
                  This picture could not load. Check that the link opens the image itself (not a web
                  page) and that the other site allows it to be shown.
                </p>
              ) : null}
              {preview.state === "ok" ? (
                <p className="text-xs text-muted-foreground">
                  Add the picture, then save the perfume.
                </p>
              ) : null}
            </>
          ) : null}
          <button
            type="button"
            className="btn-ghost justify-self-start disabled:opacity-50"
            disabled={preview?.state !== "ok" || busy !== ""}
            onClick={addLink}
          >
            Add picture
          </button>
        </div>
      ) : null}
      <div
        role={tab === "upload" ? "tabpanel" : undefined}
        className="mt-3 flex flex-wrap items-center gap-3"
      >
        {tab === "upload" ? (
          <button
            type="button"
            className="btn-ghost"
            disabled={busy !== ""}
            onClick={() => addRef.current?.click()}
          >
            Upload pictures
          </button>
        ) : null}
        <button
          type="button"
          className="btn-ghost"
          disabled={busy !== ""}
          onClick={() => setPicking(true)}
        >
          Choose from library
        </button>
        {busy ? (
          <span role="status" className="text-xs text-copper">
            {busy}
          </span>
        ) : null}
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
          if (images.some((x) => x.url === m.url))
            setError("This picture is already on the perfume.");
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
