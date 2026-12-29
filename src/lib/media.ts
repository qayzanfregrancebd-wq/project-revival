import { supabase } from "@/integrations/supabase/client";
import { IMAGE_BUCKET, imageExtension, imageProblem } from "./image-rules";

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
