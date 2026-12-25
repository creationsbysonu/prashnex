"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ApiError, apiFetch } from "@/lib/client";

/**
 * Keeps the browser honest about session state: when the API reports 401 (cookie expired,
 * revoked elsewhere, or account disabled) it sends the learner back to sign-in with a notice.
 * It checks on tab focus only, so idle tabs do not poll the API.
 */
export function SessionGuard({ locale }: { locale: string }) {
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    let checking = false;

    function sendToSignIn() {
      if (pathname.includes("/sign-in")) return;
      const returnTo = `${window.location.pathname}${window.location.search}`;
      router.replace(`/${locale}/sign-in?reason=session_expired&returnTo=${encodeURIComponent(returnTo)}`);
      router.refresh();
    }

    async function checkSession() {
      if (checking || document.visibilityState !== "visible") return;
      checking = true;
      try {
        await apiFetch("/auth/me");
      } catch (caught) {
        if (caught instanceof ApiError && caught.status === 401) sendToSignIn();
      } finally {
        checking = false;
      }
    }

    function onVisibilityChange() {
      if (document.visibilityState === "visible") void checkSession();
    }

    function onUnauthorized() {
      sendToSignIn();
    }

    window.addEventListener("px:unauthorized", onUnauthorized);
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      window.removeEventListener("px:unauthorized", onUnauthorized);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [locale, pathname, router]);

  return null;
}
