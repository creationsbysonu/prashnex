"use client";

import { usePathname, useRouter } from "next/navigation";
import { useTransition } from "react";
import { setLocaleCookie } from "@/lib/client";
import { showRouteRipple } from "@/lib/route-ripple";
import { cn } from "@prashnex/ui";
import type { Locale } from "@/i18n";

export function LocaleSwitcher({ locale, label }: { locale: Locale | string; label: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const other: "en" | "ne" = locale === "ne" ? "en" : "ne";
  const target = pathname?.match(/^\/(en|ne)(\/.*)?$/);
  const nextPath = target ? `/${other}${target[2] ?? ""}` : `/${other}`;

  function switchLocale() {
    setLocaleCookie(other);
    showRouteRipple();
    startTransition(() => {
      router.push(nextPath);
      router.refresh();
    });
  }

  return (
    <button
      type="button"
      onClick={switchLocale}
      disabled={pending}
      className={cn(
        "rounded-full border border-line/60 bg-white/30 px-3 py-1.5 text-[11px] font-semibold text-ink-muted transition-colors dark:bg-white/5",
        "hover:border-brand-400/50 hover:text-brand-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600",
        pending && "opacity-60",
      )}
      aria-label={label}
      lang={other}
    >
      <span className="sm:hidden" aria-hidden="true">
        {other === "ne" ? "ने" : "EN"}
      </span>
      <span className="hidden sm:inline">{other === "ne" ? "नेपाली" : "English"}</span>
    </button>
  );
}
