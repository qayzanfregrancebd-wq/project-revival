/** Rules for pictures uploaded from the admin area. */
export const IMAGE_BUCKET = "product-images";
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export const imageExtension = (type: string): string | null => EXTENSIONS[type] ?? null;

/** Why a file cannot be uploaded, or null when it is fine. */
export function imageProblem(file: { name: string; type: string; size: number }): string | null {
  if (!imageExtension(file.type))
    return `${file.name}: only JPG, PNG and WebP pictures can be uploaded.`;
  if (file.size > MAX_IMAGE_BYTES) return `${file.name}: the picture is larger than 5 MB.`;
  if (file.size === 0) return `${file.name}: the file is empty.`;
  return null;
}

/** Stored pictures live under one or two lowercase folders and a generated file name. */
export const isStoredImagePath = (path: string) =>
  /^[a-z0-9-]{1,40}(\/[a-z0-9-]{1,40})?\/[a-f0-9-]{36}\.(jpg|png|webp)$/.test(path);

/** Why a library picture cannot be deleted, or null when nothing uses it. */
export function deleteProblem(usedBy: string[]): string | null {
  if (usedBy.length === 0) return null;
  return `This picture is used by ${usedBy.join(", ")}. Remove it there first, or use Replace to swap the picture everywhere.`;
}

/** The storage folder of a stored picture, so a replacement lands beside the original. */
export const storageFolderOf = (path: string) => path.slice(0, Math.max(0, path.lastIndexOf("/")));

/** Why a pasted picture link cannot be used, or null when its address is fine. */
export function imageLinkProblem(link: string): string | null {
  const help = "Paste a full image address that starts with https://";
  try {
    return new URL(link).protocol === "https:" ? null : help;
  } catch {
    return help;
  }
}
