import type { SupabaseClient } from "@supabase/supabase-js";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { PromoModal } from "@/components/site/PromoPopup";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
import { IMAGE_BUCKET, imageExtension, imageLinkProblem, imageProblem } from "@/lib/image-rules";
import { destinationProblem } from "@/lib/link";
import { promoImageUrl, type Promo } from "@/lib/promo";
import { DeleteButton, Labeled, num, Pick } from "./ui";

// The generated database types do not include this table until Lovable regenerates them.
const table = () => (supabase as unknown as SupabaseClient).from("promo_popup");
const toLocal = (iso: string | null) => (iso ? new Date(Date.parse(iso) - new Date(iso).getTimezoneOffset() * 60000).toISOString().slice(0, 16) : "");
const fromLocal = (v: string) => (v ? new Date(v).toISOString() : null);

async function writeRow(row: Partial<Promo>) {
  const { data, error } = await table().update(row).eq("id", 1).select("id");
  if (error || !data?.length) throw new Error("Could not save. Check that you are signed in as the store admin.");
}
const removeFile = async (path: string) => {
  if (path.startsWith("https://")) return; // a pasted link: nothing of ours to delete
  const { error } = await supabase.storage.from(IMAGE_BUCKET).remove([path]);
  if (error) console.error(error);
};

export function PromoAdmin() {
  const saved = useQuery({
    queryKey: ["admin", "promo"],
    queryFn: async () => {
      const { data, error } = await table().select("*").eq("id", 1).single();
      if (error) throw error;
      return data as Promo;
    },
    refetchOnWindowFocus: false,
  });
  if (saved.isError) return <p role="alert" className="text-sm text-destructive">The popup settings could not be loaded. Make sure the promo_popup database script has been run.</p>;
  if (!saved.data) return <p className="text-sm text-muted-foreground">Loading…</p>;
  return <Form saved={saved.data} />;
}

function Form({ saved }: { saved: Promo }) {
  const qc = useQueryClient();
  const [d, setD] = useState({ ...saved, starts_at: toLocal(saved.starts_at), ends_at: toLocal(saved.ends_at), delay: String(saved.delay_seconds) });
  const [file, setFile] = useState<File | null>(null);
  const [local, setLocal] = useState("");
  const [preview, setPreview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [link, setLink] = useState(saved.image_path?.startsWith("https://") ? saved.image_path : "");
  const [destination, setDestination] = useState(saved.link_url ?? "");
  const goTo = destination.trim();
  const goToError = destinationProblem(goTo);
  const [radius, setRadius] = useState(saved.corner_radius ?? 20);
  // A link counts only once its picture has loaded. A chosen file takes priority over it.
  const [linkState, setLinkState] = useState<{ url: string; ok: boolean } | null>(null);
  const typed = link.trim();
  const newLink = !file && typed !== "" && typed !== saved.image_path ? typed : "";
  const linkError = newLink ? imageLinkProblem(newLink) : null;
  const linkReady = newLink !== "" && !linkError && linkState?.url === newLink && linkState.ok;
  const next = local || (linkReady ? newLink : "");
  const set = (patch: Partial<typeof d>) => setD((x) => ({ ...x, ...patch }));

  useEffect(() => {
    if (!file) return setLocal("");
    const url = URL.createObjectURL(file);
    setLocal(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const current = saved.image_path ? promoImageUrl(saved.image_path) : "";
  const now = Date.now();
  const status = !saved.image_path ? "No poster" : !saved.enabled ? "Off" : saved.ends_at && Date.parse(saved.ends_at) <= now ? "Expired" : saved.starts_at && Date.parse(saved.starts_at) > now ? "Scheduled" : "Live";

  async function run(work: () => Promise<void>, done: string) {
    setBusy(true);
    try {
      await work();
      toast.success(done);
      await qc.invalidateQueries({ queryKey: ["admin", "promo"] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  const publish = () =>
    run(async () => {
      if (newLink && !linkReady) throw new Error("The image link has not loaded. Use a link that opens the picture itself.");
      if (d.enabled && !file && !newLink && !d.image_path) throw new Error("Add a poster before turning the popup on.");
      if (d.starts_at && d.ends_at && d.ends_at <= d.starts_at) throw new Error("The end date must be after the start date.");
      if (goToError) throw new Error(goToError);
      // The column arrives with database/promo_popup_link.sql. Until then everything else still saves.
      const hasColumn = "link_url" in saved;
      if (goTo && !hasColumn) throw new Error("Run database/promo_popup_link.sql in Supabase, then reload this page.");
      let path = newLink || d.image_path;
      if (file) {
        path = `popups/${crypto.randomUUID()}.${imageExtension(file.type)}`;
        const up = await supabase.storage.from(IMAGE_BUCKET).upload(path, file, { contentType: file.type });
        if (up.error) throw new Error("The poster upload failed. Please try again.");
      }
      try {
        await writeRow({ enabled: d.enabled, image_path: path, frequency: d.frequency, delay_seconds: Math.min(120, num(d.delay)), starts_at: fromLocal(d.starts_at), ends_at: fromLocal(d.ends_at), pages: d.pages, show_desktop: d.show_desktop, show_tablet: d.show_tablet, show_mobile: d.show_mobile, include_checkout: d.include_checkout, corner_radius: radius, ...(hasColumn ? { link_url: goTo || null } : {}) });
      } catch (e) {
        if (file && path) await removeFile(path);
        throw e;
      }
      if (path !== saved.image_path && saved.image_path) await removeFile(saved.image_path);
      set({ image_path: path });
      setFile(null);
    }, "Changes saved");

  const remove = () =>
    run(async () => {
      await writeRow({ enabled: false, image_path: null, ...("link_url" in saved ? { link_url: null } : {}) });
      if (saved.image_path) await removeFile(saved.image_path);
      set({ enabled: false, image_path: null });
      setLink("");
      setDestination("");
    }, "Poster deleted and popup turned off");

  return (
    <div className="grid max-w-4xl gap-8">
      <div>
        <h2 className="font-display text-3xl text-cream">Promotional Popup Manager</h2>
        <p className="mt-1 text-sm text-muted-foreground">Status: {status}. Changes go live when you press Save changes.</p>
      </div>
      <label className="flex min-h-11 items-center gap-3 text-cream">
        <Switch checked={d.enabled} onCheckedChange={(v) => set({ enabled: v })} /> Popup {d.enabled ? "ON" : "OFF"}
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid content-start gap-2">
          <p className="eyebrow">Active poster</p>
          {current ? <img src={current} alt="Active poster" className="h-auto w-full max-w-60 border border-border" /> : <p className="text-sm text-muted-foreground">None yet.</p>}
          {current ? <div><DeleteButton label="active poster" onConfirm={remove} /></div> : null}
        </div>
        <div className="grid content-start gap-2">
          <Labeled label={current ? "Replace poster" : "Upload poster"} hint="JPG, PNG or WebP, up to 5 MB. Best size: 1080 × 1350.">
            <input key={saved.image_path} type="file" accept="image/jpeg,image/png,image/webp" className="text-sm"
              onChange={(e) => {
                const f = e.target.files?.[0] ?? null;
                const problem = f && imageProblem(f);
                if (problem) toast.error(problem);
                setFile(problem ? null : f);
              }} />
          </Labeled>
          <Labeled label="Or paste an image URL" hint="An https:// link that opens the picture itself.">
            <input type="url" className="field" placeholder="https://res.cloudinary.com/…" value={link} onChange={(e) => { setLink(e.target.value); setFile(null); }} />
          </Labeled>
          {linkError ? <p role="alert" className="text-sm text-destructive">{linkError}</p> : null}
          {newLink && !linkError ? (
            <img key={newLink} src={newLink} alt="Linked poster, not yet saved" className={linkReady ? "h-auto w-full max-w-60 border border-copper" : "sr-only"}
              onLoad={() => setLinkState({ url: newLink, ok: true })} onError={() => setLinkState({ url: newLink, ok: false })} />
          ) : null}
          {newLink && linkState?.url === newLink && !linkState.ok ? <p role="alert" className="text-sm text-destructive">This picture could not load.</p> : null}
          {local ? <img src={local} alt="New poster, not yet published" className="h-auto w-full max-w-60 border border-copper" /> : null}
          {next || current ? <div><button type="button" className="btn-ghost" onClick={() => setPreview(true)}>Preview popup</button></div> : null}
        </div>
      </div>
      <div className="grid gap-2">
        <Labeled label="Destination link (optional)" hint="For example /product/hawas-ice. Empty: the poster is not clickable.">
          <input className="field" value={destination} onChange={(e) => setDestination(e.target.value)} />
        </Labeled>
        {goToError ? <p role="alert" className="text-sm text-destructive">{goToError}</p> : null}
        {goTo && !goToError ? (
          <p className="break-all text-sm text-copper">A click opens, in the same tab: {new URL(goTo, window.location.origin).href}</p>
        ) : null}
        {goTo ? <div><button type="button" className="btn-ghost" onClick={() => setDestination("")}>Remove link</button></div> : null}
      </div>
      <Labeled label={`Rounded corners: ${radius}px`}>
        <input type="range" min={0} max={48} className="w-full max-w-sm accent-current text-copper" value={radius} onChange={(e) => setRadius(Number(e.target.value))} />
      </Labeled>
      <div className="grid gap-4 sm:grid-cols-2">
        <Labeled label="How often">
          <Pick label="How often" value={d.frequency} onChange={(v) => set({ frequency: v as Promo["frequency"] })} options={[{ value: "every_visit", label: "Every visit" }, { value: "session", label: "Once per session" }, { value: "daily", label: "Once a day" }, { value: "once", label: "Once per visitor" }]} />
        </Labeled>
        <Labeled label="Delay (seconds)" hint="0 to 120. The first page always waits for the intro.">
          <input type="number" min={0} max={120} className="field" value={d.delay} onChange={(e) => set({ delay: e.target.value })} />
        </Labeled>
        <Labeled label="Start date" hint="Empty: starts now.">
          <input type="datetime-local" className="field" value={d.starts_at} onChange={(e) => set({ starts_at: e.target.value })} />
        </Labeled>
        <Labeled label="End date" hint="Empty: no end.">
          <input type="datetime-local" className="field" value={d.ends_at} onChange={(e) => set({ ends_at: e.target.value })} />
        </Labeled>
        <Labeled label="Pages">
          <Pick label="Pages" value={d.pages} onChange={(v) => set({ pages: v as Promo["pages"] })} options={[{ value: "home", label: "Homepage only" }, { value: "all", label: "All public pages" }]} />
        </Labeled>
      </div>
      <fieldset className="grid gap-2">
        <legend className="eyebrow mb-2">Device Visibility</legend>
        {(["desktop", "mobile", "tablet"] as const).map((k) => (
          <label key={k} className="flex min-h-11 items-center gap-3 text-sm capitalize text-cream">
            <Switch checked={d[`show_${k}`]} onCheckedChange={(v) => set({ [`show_${k}`]: v })} /> {k}: {d[`show_${k}`] ? "ON" : "OFF"}
          </label>
        ))}
      </fieldset>
      <label className="flex min-h-11 items-center gap-3 text-sm text-cream">
        <Switch checked={d.include_checkout} onCheckedChange={(v) => set({ include_checkout: v })} /> Also show on cart, checkout and sign-in pages
      </label>
      <div>
        <button type="button" className="btn" disabled={busy} onClick={publish}>{busy ? "Saving…" : "Save changes"}</button>
      </div>
      {next || current ? <PromoModal radius={radius} src={next || current} open={preview} onClose={() => setPreview(false)} /> : null}
    </div>
  );
}
