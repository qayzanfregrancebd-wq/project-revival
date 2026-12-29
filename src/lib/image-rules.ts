/** Rules for pictures uploaded from the admin area. */
export const IMAGE_BUCKET = "product-images";
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const EXTENSIONS: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

export const imageExtension = (type: string): string | null => EXTENSIONS[type] ?? null;

/** Why a file cannot be uploaded, or null when it is fine. */
export function imageProblem(file: { name: string; type: string; size: number }): string | null {
  if (!imageExtension(file.type)) return `${file.name}: only JPG, PNG and WebP pictures can be uploaded.`;
  if (file.size > MAX_IMAGE_BYTES) return `${file.name}: the picture is larger than 5 MB.`;
  if (file.size === 0) return `${file.name}: the file is empty.`;
  return null;
}

/** Stored pictures live under one or two lowercase folders and a generated file name. */
export const isStoredImagePath = (path: string) => /^[a-z0-9-]{1,40}(\/[a-z0-9-]{1,40})?\/[a-f0-9-]{36}\.(jpg|png|webp)$/.test(path);
