import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { imageLinkProblem } from "@/lib/image-rules";
import { uploadImage } from "@/lib/media";
import { DeleteButton, Labeled } from "./ui";

const KEY = ["admin", "posters"];
const field = "min-h-10 w-full border border-border bg-transparent px-3 text-sm";

export function PosterAdmin() {
  const [adding, setAdding] = useState(false);
  const posters = useQuery({
    queryKey: KEY,
    queryFn: async () => {
      const { data, error } = await supabase.from("offer_posters").select("*").order("created_at");
      if (error) throw error;
      return data;
    },
  });

  return (
    <section className="mb-10 grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-3xl text-cream">Promotional Poster Manager</h2>
        <button
          type="button"
          className="btn"
          disabled={adding || !posters.data}
          onClick={() => setAdding(true)}
        >
          Upload new poster
        </button>
      </div>
      {posters.isError ? (
        <p role="alert" className="text-sm text-destructive">
          Posters could not be loaded. Check that the poster database update has been run.
        </p>
      ) : null}
      {posters.data?.length === 0 && !adding ? (
        <p className="text-sm text-muted-foreground">No posters yet.</p>
      ) : null}
      {adding ? <PosterCard onDone={() => setAdding(false)} /> : null}
      {posters.data?.map((p) => (
        <PosterCard key={p.id} poster={p} />
      ))}
    </section>
  );
}

export function PosterCard({
  poster,
  onDone,
}: {
  poster?: Tables<"offer_posters">;
  onDone?: () => void;
}) {
  const client = useQueryClient();
  const [title, setTitle] = useState(poster?.title ?? "Offer poster");
  const [url, setUrl] = useState(poster?.image_url ?? "");
  const [active, setActive] = useState(poster?.is_active ?? true);
  const [loaded, setLoaded] = useState<{ url: string; ok: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const linkError = url && !url.startsWith("/api/media/") ? imageLinkProblem(url) : null;
  const shown = url && !linkError ? url : "";
  const ready = shown !== "" && loaded?.url === shown && loaded.ok && title.trim() !== "";

  /** Runs one database change; a change that touches no row counts as a failure. */
  const run = async (
    change: () => PromiseLike<{ data: unknown[] | null; error: unknown }>,
    done: string,
  ) => {
    setBusy(true);
    const { data, error } = await change();
    setBusy(false);
    if (error || !data?.length) {
      console.error(error);
      toast.error("That did not save. Check that you are signed in as the store admin.");
      return false;
    }
    toast.success(done);
    await client.invalidateQueries({ queryKey: KEY });
    return true;
  };

  const upload = async (file?: File) => {
    if (!file) return;
    setBusy(true);
    try {
      setUrl((await uploadImage(file, "posters")).url);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "The upload failed.");
    }
    setBusy(false);
  };

  const save = async () => {
    const row = { title: title.trim(), image_url: url, is_active: active };
    const ok = await run(
      () =>
        poster
          ? supabase.from("offer_posters").update(row).eq("id", poster.id).select("id")
          : supabase.from("offer_posters").insert(row).select("id"),
      "Poster saved",
    );
    if (ok) onDone?.();
  };

  // The switch saves at once on an existing poster, so disabling hides it straight away.
  const toggle = async (on: boolean) => {
    setActive(on);
    if (
      poster &&
      !(await run(
        () =>
          supabase.from("offer_posters").update({ is_active: on }).eq("id", poster.id).select("id"),
        on ? "Poster enabled" : "Poster hidden",
      ))
    )
      setActive(!on);
  };

  return (
    <article className="grid gap-4 border border-border bg-card p-4 md:grid-cols-[14rem_minmax(0,1fr)]">
      <div className="grid content-start gap-2">
        {shown ? (
          <img
            key={shown}
            src={shown}
            alt={`Preview of ${title}`}
            className="h-auto w-full rounded-xl"
            onLoad={() => setLoaded({ url: shown, ok: true })}
            onError={() => setLoaded({ url: shown, ok: false })}
          />
        ) : (
          <p className="border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
            Preview appears here
          </p>
        )}
        {shown && loaded?.url === shown && !loaded.ok ? (
          <p role="alert" className="text-sm text-destructive">
            This picture could not load. Use a link that opens the image itself.
          </p>
        ) : null}
      </div>
      <div className="grid content-start gap-3">
        <Labeled
          label="Poster name"
          hint="Not drawn on the poster. Read aloud to visitors who cannot see it."
        >
          <input
            className={field}
            maxLength={120}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </Labeled>
        <Labeled
          label={poster ? "Replace with a file" : "Upload image"}
          hint="JPG, PNG or WebP, up to 5 MB."
        >
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="text-sm"
            disabled={busy}
            onChange={(e) => {
              void upload(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </Labeled>
        <Labeled label="Image URL">
          <input
            type="url"
            className={field}
            placeholder="https://res.cloudinary.com/…"
            value={url}
            onChange={(e) => setUrl(e.target.value.trim())}
          />
        </Labeled>
        {linkError ? (
          <p role="alert" className="text-sm text-destructive">
            {linkError}
          </p>
        ) : null}
        <label className="flex items-center gap-3 text-sm">
          <Switch checked={active} disabled={busy} onCheckedChange={(on) => void toggle(on)} />
          {active ? "Enabled" : "Disabled"}
        </label>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="btn disabled:opacity-50"
            disabled={!ready || busy}
            onClick={() => void save()}
          >
            {busy ? "Please wait…" : "Save changes"}
          </button>
          {poster ? (
            <DeleteButton
              label={title}
              onConfirm={() =>
                void run(
                  () => supabase.from("offer_posters").delete().eq("id", poster.id).select("id"),
                  "Poster deleted",
                )
              }
            />
          ) : (
            <button type="button" className="btn-ghost" onClick={onDone}>
              Cancel
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
