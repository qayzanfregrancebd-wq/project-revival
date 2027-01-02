import type { SupabaseClient } from "@supabase/supabase-js";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { PerfumeView } from "@/components/site/PerfumeSection";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
import { imageLinkProblem } from "@/lib/image-rules";
import { uploadImage } from "@/lib/media";
import type { PerfumePoster, PerfumeSettings } from "@/lib/perfume-section";
import { DeleteButton, Labeled } from "./ui";
import { matches, NoResults, SearchBar, useSearch } from "./search";

const db = supabase as unknown as SupabaseClient;
const KEY = ["admin", "perfume-posters"];
type Change = PromiseLike<{ data: unknown[] | null; error: unknown }>;

/** A change that touches no row counts as a failure. */
async function saved(change: Change, done: string) {
  const { data, error } = await change;
  if (error || !data?.length) {
    console.error(error);
    toast.error("That did not save. Check that you are signed in as the admin.");
    return false;
  }
  toast.success(done);
  return true;
}

function usePosters() {
  return useQuery({
    queryKey: KEY,
    queryFn: async () => {
      const { data, error } = await db.from("perfume_posters").select("*").order("position").order("created_at");
      if (error) throw error;
      return data as PerfumePoster[];
    },
  });
}

const problem = <p role="alert" className="text-sm text-destructive">Could not load. Check that the 0011_perfume_section database script has been run.</p>;

export function PerfumeAdmin() {
  const client = useQueryClient();
  const posters = usePosters();
  const [adding, setAdding] = useState(false);
  const [dragged, setDragged] = useState<string | null>(null);
  const search = useSearch();
  const perfumes = useQuery({
    queryKey: ["admin", "product-names"],
    queryFn: async () => {
      const { data, error } = await db.from("products").select("id, name, slug");
      if (error) throw error;
      return data as { id: string; name: string; slug: string }[];
    },
  });
  // A poster matches on its own name, its link, or the perfume that link opens.
  const visible = (p: PerfumePoster) => {
    const link = p.link_url ?? "";
    const linked = (perfumes.data ?? []).filter((x) => link.split("?")[0]?.endsWith(`/product/${x.slug}`));
    return matches(search.query, p.name, link, ...linked.map((x) => x.name));
  };
  const refresh = async () => {
    await client.invalidateQueries({ queryKey: KEY });
    await client.invalidateQueries({ queryKey: ["perfume-section"] });
  };

  const place = async (id: string, to: number) => {
    const list = [...(posters.data ?? [])];
    const from = list.findIndex((p) => p.id === id);
    if (from < 0 || to < 0 || to >= list.length || from === to) return;
    list.splice(to, 0, ...list.splice(from, 1));
    const results = await Promise.all(list.map((p, i) => db.from("perfume_posters").update({ position: i }).eq("id", p.id)));
    if (results.some((r) => r.error)) toast.error("The new order could not be saved.");
    else toast.success("Order saved");
    await refresh();
  };

  return (
    <div className="grid max-w-3xl gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-3xl text-cream">Perfume Section</h2>
        <button type="button" className="btn" disabled={adding || !posters.data} onClick={() => setAdding(true)}>
          New poster
        </button>
      </div>
      <p className="text-sm text-muted-foreground">Drag a poster onto another, or use the arrows, to change the order. Headings and display settings are in Website Content.</p>
      {posters.isError ? problem : null}
      {posters.data?.length === 0 && !adding ? <p className="text-sm text-muted-foreground">No posters yet.</p> : null}
      {adding ? <PosterForm position={posters.data?.length ?? 0} onSaved={refresh} onClose={() => setAdding(false)} /> : null}
      <SearchBar value={search.term} onChange={search.setTerm} placeholder="Search perfume section..." />
      {search.query && posters.data && !posters.data.some(visible) ? <NoResults query={search.query} /> : null}
      {posters.data?.map((p, i) => (
        // Hidden rather than removed, so unsaved edits survive a search.
        <div key={p.id} hidden={!visible(p)} draggable={!search.query} onDragStart={() => setDragged(p.id)} onDragOver={(e) => e.preventDefault()} onDrop={() => dragged && void place(dragged, i)}>
          <div className="flex gap-2 pb-1">
            <button type="button" className="btn-ghost" aria-label={`Move ${p.name} up`} disabled={i === 0 || search.query !== ""} onClick={() => void place(p.id, i - 1)}>↑</button>
            <button type="button" className="btn-ghost" aria-label={`Move ${p.name} down`} disabled={i === (posters.data?.length ?? 0) - 1 || search.query !== ""} onClick={() => void place(p.id, i + 1)}>↓</button>
          </div>
          <PosterForm poster={p} position={p.position} onSaved={refresh} />
        </div>
      ))}
    </div>
  );
}

export function PosterForm({ poster, position, onSaved, onClose }: { poster?: PerfumePoster; position: number; onSaved: () => Promise<unknown>; onClose?: () => void }) {
  const [name, setName] = useState(poster?.name ?? "");
  const [image, setImage] = useState(poster?.image_url ?? "");
  const [link, setLink] = useState(poster?.link_url ?? "");
  const [published, setPublished] = useState(poster?.published ?? true);
  const [busy, setBusy] = useState(false);

  const upload = async (file?: File) => {
    if (!file) return;
    setBusy(true);
    try {
      setImage((await uploadImage(file, "perfumes")).url);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "The upload failed.");
    }
    setBusy(false);
  };

  const save = async () => {
    const to = link.trim();
    if (!name.trim()) return void toast.error("Enter a poster name.");
    if (!image) return void toast.error("Add a poster image.");
    if (!image.startsWith("/api/media/") && imageLinkProblem(image)) return void toast.error(imageLinkProblem(image));
    if (to && !/^(https:\/\/|\/($|[^/]))/.test(to)) return void toast.error("The link must start with https:// or be a page such as /shop.");
    setBusy(true);
    const row = { name: name.trim(), image_url: image, link_url: to, published };
    const ok = await saved(poster ? db.from("perfume_posters").update(row).eq("id", poster.id).select("id") : db.from("perfume_posters").insert({ ...row, position }).select("id"), "Poster saved");
    if (ok) {
      await onSaved();
      onClose?.();
    }
    setBusy(false);
  };

  return (
    <article className="grid gap-3 border border-border bg-card p-4 sm:grid-cols-[10rem_minmax(0,1fr)]">
      {image ? <img src={image} alt={`Preview of ${name || "the new poster"}`} className="h-auto w-full rounded-xl" /> : <p className="border border-dashed border-border p-4 text-center text-xs text-muted-foreground">Preview</p>}
      <div className="grid content-start gap-3">
        <Labeled label="Poster name" hint="Only you see this; it also describes the image to screen readers.">
          <input className="field" maxLength={120} value={name} onChange={(e) => setName(e.target.value)} />
        </Labeled>
        <Labeled label={poster ? "Replace image" : "Upload image"} hint="JPG, PNG or WebP, up to 5 MB.">
          <input type="file" accept="image/jpeg,image/png,image/webp" className="text-sm" disabled={busy} onChange={(e) => { void upload(e.target.files?.[0]); e.target.value = ""; }} />
        </Labeled>
        <Labeled label="Or image URL">
          <input type="url" className="field" value={image} onChange={(e) => setImage(e.target.value.trim())} />
        </Labeled>
        <Labeled label="Destination URL" hint="For example /shop?q=Lattafa or /product/your-perfume">
          <input className="field" value={link} onChange={(e) => setLink(e.target.value)} />
        </Labeled>
        <label className="flex items-center gap-3 text-sm">
          <Switch checked={published} onCheckedChange={setPublished} />
          {published ? "Published" : "Unpublished"}
        </label>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn" disabled={busy} onClick={() => void save()}>
            {busy ? "Please wait…" : "Save changes"}
          </button>
          {poster ? (
            <DeleteButton label={poster.name} onConfirm={() => void saved(db.from("perfume_posters").delete().eq("id", poster.id).select("id"), "Poster deleted").then(onSaved)} />
          ) : (
            <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
          )}
        </div>
      </div>
    </article>
  );
}

const TEXTS = [["eyebrow", "Small label"], ["heading", "Main heading"], ["subtitle", "Subtitle"], ["description", "Description"], ["view_all_text", "View All button text"]] as const;
const SWITCHES = [["enabled", "Enable Perfume Section"], ["show_view_all", "Show View All button"], ["show_arrows", "Show navigation arrows"], ["autoplay", "Autoplay"]] as const;

export function PerfumeSettingsPanel() {
  const settings = useQuery({
    queryKey: ["admin", "perfume-settings"],
    queryFn: async () => {
      const { data, error } = await db.from("perfume_section").select("*").eq("id", 1).single();
      if (error) throw error;
      return data as PerfumeSettings;
    },
    refetchOnWindowFocus: false,
  });
  return (
    <section className="grid gap-4 border border-border p-4">
      <h2 className="font-display text-3xl text-cream">Perfume Section Settings</h2>
      {settings.isError ? problem : null}
      {settings.data ? <SettingsForm initial={settings.data} /> : null}
    </section>
  );
}

function SettingsForm({ initial }: { initial: PerfumeSettings }) {
  const client = useQueryClient();
  const posters = usePosters();
  const [s, setS] = useState(initial);
  const [preview, setPreview] = useState(false);
  const set = <K extends keyof PerfumeSettings>(k: K, v: PerfumeSettings[K]) => setS((x) => ({ ...x, [k]: v }));
  const save = async () => {
    if (!(s.autoplay_seconds >= 2 && s.autoplay_seconds <= 30)) return void toast.error("Autoplay speed must be 2 to 30 seconds.");
    const { id: _id, ...row } = s as PerfumeSettings & { id?: number };
    if (await saved(db.from("perfume_section").update(row).eq("id", 1).select("id"), "Settings saved")) {
      await client.invalidateQueries({ queryKey: ["admin", "perfume-settings"] });
      await client.invalidateQueries({ queryKey: ["perfume-section"] });
    }
  };
  return (
    <div className="grid gap-3">
      {SWITCHES.map(([k, label]) => (
        <label key={k} className="flex min-h-11 items-center gap-3 text-sm">
          <Switch checked={s[k]} onCheckedChange={(v) => set(k, v)} />
          {label}
        </label>
      ))}
      {TEXTS.map(([k, label]) => (
        <Labeled key={k} label={label}>
          <input className="field" maxLength={300} value={s[k]} onChange={(e) => set(k, e.target.value)} />
        </Labeled>
      ))}
      <Labeled label="Autoplay speed (seconds)">
        <input type="number" min={2} max={30} className="field max-w-40" value={s.autoplay_seconds} onChange={(e) => set("autoplay_seconds", Number(e.target.value))} />
      </Labeled>
      <Labeled label="Posters visible on desktop">
        <select className="field max-w-40" value={s.per_desktop} onChange={(e) => set("per_desktop", Number(e.target.value))}>
          <option value={2}>2</option>
          <option value={3}>3</option>
          <option value={4}>4</option>
        </select>
      </Labeled>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn" onClick={() => void save()}>Save Changes</button>
        <button type="button" className="btn-ghost" aria-pressed={preview} onClick={() => setPreview((v) => !v)}>{preview ? "Close preview" : "Preview"}</button>
      </div>
      {preview ? (
        <div className="min-w-0 border border-dashed border-copper/50 p-3">
          {s.enabled ? <PerfumeView settings={s} posters={(posters.data ?? []).filter((p) => p.published)} /> : <p className="text-sm text-muted-foreground">The section is off: visitors see nothing.</p>}
        </div>
      ) : null}
    </div>
  );
}
