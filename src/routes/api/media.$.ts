import { createFileRoute } from "@tanstack/react-router";
import { IMAGE_BUCKET, isStoredImagePath } from "@/lib/image-rules";

const TYPES: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };

/** Serves the store's uploaded pictures to visitors. Only picture files from the store's image storage are returned. */
export const Route = createFileRoute("/api/media/$")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const path = params._splat ?? "";
        if (!isStoredImagePath(path)) return new Response("Not found", { status: 404 });
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data, error } = await supabaseAdmin.storage.from(IMAGE_BUCKET).download(path);
        if (error || !data) return new Response("Not found", { status: 404 });
        const ext = path.slice(path.lastIndexOf(".") + 1);
        return new Response(data, {
          headers: {
            "Content-Type": TYPES[ext] ?? "application/octet-stream",
            // File names are generated once and never reused, so they can be cached for good.
            "Cache-Control": "public, max-age=31536000, immutable",
            "X-Content-Type-Options": "nosniff",
          },
        });
      },
    },
  },
});
