import type { MouseEvent } from "react";

/** Why a destination link cannot be used, or null. Empty is allowed. Same rule as the Offers field. */
export function destinationProblem(link: string): string | null {
  const help = "The link must start with https:// or be a page such as /shop.";
  if (!link) return null;
  if (/[\s\\]/.test(link)) return help;
  if (/^\/($|[^/])/.test(link)) return null;
  if (!link.startsWith("https://")) return help;
  try {
    new URL(link);
    return null;
  } catch {
    return help;
  }
}

/**
 * Click handler for a destination link. Pages of this shop change without a reload and return true;
 * everything else is left to the browser, which opens it in the same tab.
 */
export function followInApp(
  e: MouseEvent<HTMLAnchorElement>,
  push: (path: string) => void,
): boolean {
  if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return false;
  const url = new URL(e.currentTarget.href);
  if (url.origin !== window.location.origin || url.pathname.startsWith("/api/")) return false;
  e.preventDefault();
  push(url.pathname + url.search + url.hash);
  return true;
}
