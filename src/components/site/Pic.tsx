import { useEffect, useRef, useState } from "react";
import { FALLBACK_IMAGE, IMAGES } from "@/lib/images";
import type { Product } from "@/lib/pricing";

interface PicProps {
  name: string;
  alt: string;
  /** How wide the image is shown, so phones download the small file. */
  sizes: string;
  className?: string;
  /** Only for the first image a visitor sees. */
  priority?: boolean;
}

/**
 * Counts failed loads of one picture: 0 = fine, 1 = try once more, 2 = give up.
 * Also catches a failure that happened before the page became interactive.
 */
function useLoadFailures(id: string) {
  const ref = useRef<HTMLImageElement>(null);
  const [fail, setFail] = useState({ id, n: 0 });
  const n = fail.id === id ? fail.n : 0;
  const onError = () => setFail((f) => ({ id, n: (f.id === id ? f.n : 0) + 1 }));
  useEffect(() => {
    const el = ref.current;
    if (n < 2 && el && el.complete && el.naturalWidth === 0 && el.currentSrc) onError();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, n]);
  return { ref, n, onError };
}

/** Starts downloading a picture before it is shown, so it is ready when its slide comes in. */
export function preloadPic(name: string, sizes: string) {
  const im = IMAGES[name];
  if (!im) return;
  const el = new Image();
  el.sizes = sizes;
  el.srcset = `${im.sm} ${im.smW}w, ${im.lg} ${im.w}w`;
  el.src = im.lg;
}

/**
 * Responsive WebP image: two widths, lazy by default, with reserved space so the page never jumps.
 * A picture that fails to load is tried once more; if it still fails it stays empty instead of showing a broken icon.
 */
export function Pic({ name, alt, sizes, className, priority = false }: PicProps) {
  const direct = name.startsWith("/api/media/") || name.startsWith("https://");
  const im = direct ? { lg: name, sm: name, smW: 720, w: 720, h: 960 } : IMAGES[name] ?? FALLBACK_IMAGE;
  const { ref, n, onError } = useLoadFailures(name);
  return (
    <img
      ref={ref}
      src={n === 1 ? `${im.lg}?retry=1` : im.lg}
      {...(n === 0 ? { srcSet: `${im.sm} ${im.smW}w, ${im.lg} ${im.w}w`, sizes } : {})}
      width={im.w}
      height={im.h}
      alt={n >= 2 ? "" : alt}
      decoding="async"
      draggable={false}
      className={className}
      onError={onError}
      {...(n >= 2 ? { style: { visibility: "hidden" as const } } : {})}
      {...(priority ? { fetchPriority: "high" as const } : { loading: "lazy" as const })}
    />
  );
}

/** A perfume's own photo; if that photo cannot be loaded, its stand-in picture is shown instead. */
export function ProductPic({
  product,
  sizes,
  className,
  priority = false,
}: {
  product: Pick<Product, "name" | "imageKey" | "imageUrl">;
  sizes: string;
  className?: string;
  priority?: boolean;
}) {
  const url = product.imageUrl ?? "";
  const { ref, n, onError } = useLoadFailures(url);
  if (url && n === 0)
    return (
      <img
        ref={ref}
        src={url}
        alt={product.name}
        width={720}
        height={960}
        decoding="async"
        draggable={false}
        className={className}
        onError={onError}
        {...(priority ? { fetchPriority: "high" as const } : { loading: "lazy" as const })}
      />
    );
  return <Pic name={product.imageKey} alt={product.name} sizes={sizes} priority={priority} {...(className ? { className } : {})} />;
}
