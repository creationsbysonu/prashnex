"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { hideRouteRipple, showRouteRipple } from "@/lib/route-ripple";

/** Only show the ripple if navigation takes long enough to notice. */
const SHOW_DELAY_MS = 110;

/**
 * Screen-change feedback for the whole app. Internal links and full-page form posts
 * trigger a grid ripple from the click point; the overlay fades out when the new
 * route mounts. Fast client-side navigations finish before the delay, so they never flash.
 */
export function RouteRipple() {
  const pathname = usePathname();
  const pendingRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    window.clearTimeout(pendingRef.current);
    pendingRef.current = undefined;
    hideRouteRipple();
  }, [pathname]);

  useEffect(() => {
    function onClick(event: MouseEvent) {
      if (
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }
      const anchor = (event.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!anchor || anchor.dataset.noRipple !== undefined) return;
      if (anchor.target && anchor.target !== "_self") return;
      if (anchor.hasAttribute("download")) return;

      let url: URL;
      try {
        url = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname && url.search === window.location.search) {
        return;
      }

      const origin = { x: event.clientX, y: event.clientY };
      window.clearTimeout(pendingRef.current);
      pendingRef.current = window.setTimeout(() => {
        pendingRef.current = undefined;
        showRouteRipple(origin);
      }, SHOW_DELAY_MS);
    }

    function onSubmit(event: SubmitEvent) {
      if (event.defaultPrevented) return;
      const form = event.target as HTMLFormElement | null;
      if (!form || form.dataset.noRipple !== undefined) return;
      showRouteRipple();
    }

    document.addEventListener("click", onClick);
    document.addEventListener("submit", onSubmit);
    return () => {
      window.clearTimeout(pendingRef.current);
      pendingRef.current = undefined;
      document.removeEventListener("click", onClick);
      document.removeEventListener("submit", onSubmit);
      hideRouteRipple(true);
    };
  }, []);

  return null;
}
