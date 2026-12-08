"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ApiError, apiFetch } from "@/lib/client";

const CHECK_INTERVAL_MS = 5 * 60 * 1000;

/**
 * Keeps the browser honest about session state: when the API reports 401 (cookie expired,
 * revoked elsewhere, or account disabled) it sends the learner back to sign-in with a notice.
 */
export function SessionGuard({ locale }: { locale: string }) {
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    let redirecting = false;

    function sendToSignIn() {
      if (redirecting || pathname.includes("/sign-in")) return;
      redirecting = true;
      const returnTo = `${window.location.pathname}${window.location.search}`;
      router.replace(`/${locale}/sign-in?reason=session_expired&returnTo=${encodeURIComponent(returnTo)}`);
      router.refresh();
    }

    async function checkSession() {
      try {
        await apiFetch("/auth/me");
      } catch (caught) {
        if (caught instanceof ApiError && caught.status === 401) sendToSignIn();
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

    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") void checkSession();
    }, CHECK_INTERVAL_MS);

    return () => {
      window.removeEventListener("px:unauthorized", onUnauthorized);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.clearInterval(timer);
    };
  }, [locale, pathname, router]);

  return null;
}
