import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { deleteProblem } from "@/lib/image-rules";
import { deleteImage, replaceImage, uploadImage } from "@/lib/media";
import { DeleteButton, Labeled, Modal, Pick } from "./ui";

export type MediaRow = Tables<"media"> & { product_images: { product_id: string; products: { name: string } | null }[] };

const PAGE = 48;
const ALL = "__all";
const DEFAULT_FOLDER = "General";
const ACCEPT = "image/jpeg,image/png,image/webp";
const usedIn = (m: MediaRow) => [...new Set(m.product_images.flatMap((i) => (i.products ? [i.products.name] : [])))];
const sizeLabel = (bytes: number) => (bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`);
const message = (e: unknown, fallback: string) => (e instanceof Error ? e.message : fallback);

function useFolders() {
  return useQuery({
    queryKey: ["admin", "media-folders"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("media_folders");
      if (error) throw error;
      return data;
    },
  });
}

/** Search, filter, upload and browse the store's pictures. With onPick it works as a chooser; without it, a picture opens for editing. */
function MediaBrowser({ onPick }: { onPick?: (m: MediaRow) => void }) {
  const qc = useQueryClient();
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [text, setText] = useState("");
  const [term, setTerm] = useState("");
  const [folder, setFolder] = useState(ALL);
  const [limit, setLimit] = useState(PAGE);
  const [openId, setOpenId] = useState<string | null>(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const id = setTimeout(() => {
      setTerm(text.trim().replace(/[%_,()\\]/g, ""));
      setLimit(PAGE);
    }, 300);
    return () => clearTimeout(id);
  }, [text]);

  const folders = useFolders();
  const list = useQuery({
    queryKey: ["admin", "media", term, folder, limit],
    placeholderData: keepPreviousData,
    queryFn: async () => {
      let q = supabase
        .from("media")
        .select("*, product_images(product_id, products(name))", { count: "exact" })
        .order("created_at", { ascending: false })
        .order("id")
        .range(0, limit - 1);
      if (folder !== ALL) q = q.eq("folder", folder);
      if (term) q = q.ilike("name", `%${term}%`);
      const { data, error: e, count } = await q;
      if (e) throw e;
      return { rows: data as MediaRow[], total: count ?? data.length };
    },
  });
  const refresh = async () => {
    await qc.invalidateQueries({ queryKey: ["admin"] });
    await router.invalidate();
  };

  const target = folder === ALL ? DEFAULT_FOLDER : folder;
  const upload = async (files: File[]) => {
    if (files.length === 0) return;
    setError("");
    const problems: string[] = [];
    let done = 0;
    for (const [i, file] of files.entries()) {
      setBusy(files.length > 1 ? `Uploading ${i + 1} of ${files.length}…` : "Uploading…");
      try {
        await uploadImage(file, target);
        done += 1;
      } catch (e) {
        problems.push(message(e, "The upload failed."));
      }
    }
    setBusy("");
    setError(problems.join(" "));
    if (done > 0) {
      toast.success(done === 1 ? "Picture uploaded" : `${done} pictures uploaded`);
      await refresh();
    }
  };

  const rows = list.data?.rows ?? [];
  const total = list.data?.total ?? 0;
  const open = rows.find((m) => m.id === openId) ?? null;
  const folderOptions = [{ value: ALL, label: "All folders" }, ...(folders.data ?? []).map((f) => ({ value: f.folder, label: `${f.folder} (${f.pictures})` }))];

  return (
    <div className="min-w-0">
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,14rem)_auto] sm:items-end">
        <Labeled label="Search pictures">
          <input className="field" type="search" placeholder="Search by name" value={text} onChange={(e) => setText(e.target.value)} />
        </Labeled>
        <Labeled label="Folder">
          <Pick
            label="Folder"
            value={folder}
            onChange={(v) => {
              setFolder(v);
              setLimit(PAGE);
            }}
            options={folderOptions}
          />
        </Labeled>
        <button type="button" className="btn" disabled={busy !== ""} onClick={() => fileRef.current?.click()}>
          Upload pictures
        </button>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">
        JPG, PNG or WebP, up to 5 MB each. New pictures go into the folder “{target}”.{" "}
        {busy ? (
          <span role="status" className="text-copper">
            {busy}
          </span>
        ) : null}
      </p>
      <input
        ref={fileRef}
        type="file"
        aria-label="Upload pictures to the library"
        accept={ACCEPT}
        multiple
        className="sr-only"
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          e.target.value = "";
          void upload(files);
        }}
      />
      {error ? (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {error}
        </p>
      ) : null}

      {list.isLoading ? <p className="mt-6 text-sm text-muted-foreground">Loading pictures…</p> : null}
      {list.error ? (
        <p role="alert" className="mt-6 text-sm text-destructive">
          Could not load the pictures. Please reload the page.
        </p>
      ) : null}
      {list.data && rows.length === 0 ? (
        <p className="mt-6 border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
          {term || folder !== ALL ? "No pictures match this search." : "No pictures yet. Upload the first ones with the button above."}
        </p>
      ) : null}

      {rows.length > 0 ? (
        <>
          <p className="mt-6 text-xs text-muted-foreground">
            Showing {rows.length} of {total} picture{total === 1 ? "" : "s"}.
          </p>
          <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {rows.map((m) => {
              const used = usedIn(m);
              return (
                <li key={m.id} className="min-w-0">
                  <button
                    type="button"
                    aria-label={onPick ? `Use ${m.name}` : `Open ${m.name}`}
                    className="grid w-full min-w-0 gap-2 border border-border bg-card p-2 text-left transition-colors hover:border-copper focus-visible:border-copper"
                    onClick={() => (onPick ? onPick(m) : setOpenId(m.id))}
                  >
                    <span className="relative block aspect-square bg-secondary">
                      <img src={m.url} alt="" loading="lazy" className="absolute inset-0 size-full object-contain" />
                    </span>
                    <span className="truncate text-sm text-cream">{m.name}</span>
                    <span className="truncate text-xs text-muted-foreground">
                      {m.folder} · {used.length > 0 ? `Used by ${used.length}` : "Not used"}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          {rows.length < total ? (
            <button type="button" className="btn-ghost mt-4" disabled={list.isFetching} onClick={() => setLimit((n) => n + PAGE)}>
              {list.isFetching ? "Loading…" : "Show more"}
            </button>
          ) : null}
        </>
      ) : null}

      {open ? <MediaDetails key={open.id} media={open} folders={(folders.data ?? []).map((f) => f.folder)} onClose={() => setOpenId(null)} onChanged={refresh} /> : null}
    </div>
  );
}

function MediaDetails({ media, folders, onClose, onChanged }: { media: MediaRow; folders: string[]; onClose: () => void; onChanged: () => Promise<void> }) {
  const replaceRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState(media.name);
  const [folder, setFolder] = useState(media.folder);
  const [error, setError] = useState("");
  const used = usedIn(media);
  const blocked = deleteProblem(used);

  const save = useMutation({
    mutationFn: async () => {
      const { error: e } = await supabase
        .from("media")
        .update({ name: name.trim().slice(0, 120), folder: folder.trim().slice(0, 40) || DEFAULT_FOLDER })
        .eq("id", media.id);
      if (e) throw new Error("The changes could not be saved. Please try again.");
    },
    onSuccess: async () => {
      toast.success("Picture saved");
      await onChanged();
      onClose();
    },
    onError: (e: Error) => setError(e.message),
  });
  const replace = useMutation({
    mutationFn: (file: File) => replaceImage(media, file),
    onSuccess: async () => {
      toast.success(used.length > 0 ? "Picture replaced everywhere it is used" : "Picture replaced");
      await onChanged();
    },
    onError: (e: Error) => setError(e.message),
  });
  const remove = useMutation({
    mutationFn: () => deleteImage(media),
    onSuccess: async () => {
      toast.success("Picture deleted");
      onClose();
      await onChanged();
    },
    onError: (e: Error) => setError(e.message),
  });
  const working = save.isPending || replace.isPending || remove.isPending;

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError("");
    if (name.trim().length === 0) return setError("Give the picture a name.");
    save.mutate();
  };

  return (
    <Modal open onClose={onClose} title="Picture" description="Rename it, move it to a folder, replace the file or delete it.">
      <form onSubmit={onSubmit} className="grid gap-4">
        <div className="relative aspect-[4/3] border border-border bg-secondary">
          <img src={media.url} alt={media.name} className="absolute inset-0 size-full object-contain" />
        </div>
        <p className="text-xs text-muted-foreground">
          {sizeLabel(media.size_bytes)} · added {new Date(media.created_at).toLocaleDateString()}
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Labeled label="Name">
            <input className="field" maxLength={120} value={name} onChange={(e) => setName(e.target.value)} />
          </Labeled>
          <Labeled label="Folder" hint="Type a new name to start a new folder.">
            <input className="field" maxLength={40} value={folder} onChange={(e) => setFolder(e.target.value)} />
          </Labeled>
        </div>
        {folders.length > 1 ? (
          <div className="flex flex-wrap gap-2" aria-label="Existing folders">
            {folders.map((f) => (
              <button
                key={f}
                type="button"
                className={`min-h-9 border px-3 text-xs ${f === folder ? "border-copper text-copper" : "border-border text-muted-foreground hover:border-copper hover:text-copper"}`}
                onClick={() => setFolder(f)}
              >
                {f}
              </button>
            ))}
          </div>
        ) : null}
        <div className="border border-border p-3 text-sm">
          <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">Used by</p>
          <p className="mt-1 text-cream">{used.length > 0 ? used.join(", ") : "Not used anywhere yet."}</p>
        </div>
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className="btn-ghost" disabled={working} onClick={() => replaceRef.current?.click()}>
            {replace.isPending ? "Replacing…" : "Replace file"}
          </button>
          {blocked ? null : <DeleteButton label={media.name} onConfirm={() => remove.mutate()} />}
          <span className="ml-auto flex flex-wrap gap-2">
            <button type="button" className="btn-ghost" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn" disabled={working}>
              {save.isPending ? "Saving…" : "Save"}
            </button>
          </span>
        </div>
        {blocked ? <p className="text-xs text-muted-foreground">{blocked}</p> : null}
        <input
          ref={replaceRef}
          type="file"
          aria-label="Replace file"
          accept={ACCEPT}
          className="sr-only"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            setError("");
            if (file) replace.mutate(file);
          }}
        />
      </form>
    </Modal>
  );
}

export function MediaLibrary() {
  return (
    <div>
      <p className="mb-5 text-sm text-muted-foreground">Every picture uploaded to the store. Open a picture to rename it, move it, replace it or delete it.</p>
      <MediaBrowser />
    </div>
  );
}

/** Chooser that lets another screen reuse a picture from the library. */
export function MediaPicker({ open, onClose, onPick }: { open: boolean; onClose: () => void; onPick: (m: { media_id: string; url: string }) => void }) {
  return (
    <Modal open={open} onClose={onClose} title="Choose a picture" description="Pick a picture from the library, or upload a new one here.">
      {open ? (
        <MediaBrowser
          onPick={(m) => {
            onPick({ media_id: m.id, url: m.url });
            onClose();
          }}
        />
      ) : null}
    </Modal>
  );
}
