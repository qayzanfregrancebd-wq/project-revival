import { supabase } from "@/integrations/supabase/client";
import { IMAGE_BUCKET, imageExtension, imageProblem, storageFolderOf } from "./image-rules";

export interface UploadedImage {
  media_id: string;
  url: string;
}

const folderSlug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "images";

/** Uploads one picture to the store's image storage and records it in the image library. Admins only; the database enforces it. */
export async function uploadImage(file: File, folder: string): Promise<UploadedImage> {
  const problem = imageProblem(file);
  if (problem) throw new Error(problem);
  const path = `${folderSlug(folder)}/${crypto.randomUUID()}.${imageExtension(file.type)}`;
  const up = await supabase.storage.from(IMAGE_BUCKET).upload(path, file, { contentType: file.type, cacheControl: "31536000" });
  if (up.error) {
    console.error(up.error);
    throw new Error(`${file.name}: the upload failed. Check that you are signed in as the store admin and try again.`);
  }
  const { data, error } = await supabase
    .from("media")
    .insert({ path, url: `/api/media/${path}`, name: file.name.replace(/\.[^.]+$/, "").slice(0, 120) || "Picture", folder, content_type: file.type, size_bytes: file.size })
    .select("id, url")
    .single();
  if (error) {
    console.error(error);
    throw new Error(`${file.name}: the picture was uploaded but could not be saved to the image library.`);
  }
  return { media_id: data.id, url: data.url };
}

/** Swaps the file behind a library picture. Every perfume that uses the picture shows the new one; the database keeps the links. */
export async function replaceImage(media: { id: string; path: string }, file: File): Promise<void> {
  const problem = imageProblem(file);
  if (problem) throw new Error(problem);
  const path = `${storageFolderOf(media.path) || "images"}/${crypto.randomUUID()}.${imageExtension(file.type)}`;
  const up = await supabase.storage.from(IMAGE_BUCKET).upload(path, file, { contentType: file.type, cacheControl: "31536000" });
  if (up.error) {
    console.error(up.error);
    throw new Error(`${file.name}: the upload failed. Check that you are signed in as the store admin and try again.`);
  }
  const { data, error } = await supabase.from("media").update({ path, url: `/api/media/${path}`, content_type: file.type, size_bytes: file.size }).eq("id", media.id).select("id");
  if (error || data.length === 0) {
    if (error) console.error(error);
    await supabase.storage.from(IMAGE_BUCKET).remove([path]);
    throw new Error("The picture could not be replaced. Please try again.");
  }
  const old = await supabase.storage.from(IMAGE_BUCKET).remove([media.path]);
  if (old.error) console.error(old.error);
}

/** Deletes a library picture. The database refuses while a perfume still uses it. */
export async function deleteImage(media: { id: string; path: string }): Promise<void> {
  const { data, error } = await supabase.from("media").delete().eq("id", media.id).select("id");
  if (error) {
    if (error.message.includes("media_in_use")) throw new Error("This picture is still used on the site. Remove it there first.");
    console.error(error);
    throw new Error("The picture could not be deleted. Please try again.");
  }
  if (data.length === 0) throw new Error("The picture could not be deleted. Check that you are signed in as the store admin.");
  const gone = await supabase.storage.from(IMAGE_BUCKET).remove([media.path]);
  if (gone.error) console.error(gone.error);
}
