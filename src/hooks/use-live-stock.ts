import { useRouter, useRouterState } from "@tanstack/react-router";
import { useEffect } from "react";

const SHOPPING = /^\/(shop|decants|product|cart|checkout)(\/|$)/;

/** Reloads the catalogue while a shopping page is on screen, so sizes update without a manual refresh. */
export function useLiveStock() {
  const router = useRouter();
  const path = useRouterState({ select: (s) => s.location.pathname });
  useEffect(() => {
    if (!SHOPPING.test(path)) return;
    const refresh = () => {
      if (document.visibilityState === "visible") void router.invalidate();
    };
    refresh();
    const timer = setInterval(refresh, 20_000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [path, router]);
}
