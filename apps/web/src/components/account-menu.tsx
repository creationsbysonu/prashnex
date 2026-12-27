"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { cn } from "@prashnex/ui";
import { ApiError, apiFetch } from "@/lib/client";

interface AccountLabels {
  menu: string;
  dashboard: string;
  progress: string;
  saved: string;
  myQuestions: string;
  settings: string;
  signOut: string;
}

export function AccountMenu({
  locale,
  name,
  email,
  labels,
}: {
  locale: string;
  name: string;
  email: string;
  labels: AccountLabels;
}) {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: MouseEvent | TouchEvent) {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("touchstart", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("touchstart", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  async function signOut() {
    setPending(true);
    setError(null);
    try {
      await apiFetch("/auth/logout", { method: "POST", body: JSON.stringify({}) });
      router.replace(`/${locale}/sign-in`);
      router.refresh();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Sign out failed. Please try again.");
      setPending(false);
    }
  }

  const itemClass =
    "flex w-full items-center rounded-sm px-3 py-2 text-left text-sm text-ink transition-colors hover:bg-surface-muted";

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={labels.menu}
        className={cn(
          "flex h-8 items-center gap-2 rounded-md border border-line bg-surface pl-1 pr-2.5 text-xs font-semibold text-ink transition-colors hover:bg-surface-muted",
          open && "bg-surface-muted",
        )}
      >
        <span
          aria-hidden="true"
          className="flex size-7 items-center justify-center rounded-full bg-brand-700 text-xs font-bold uppercase text-white"
        >
          {name.slice(0, 1)}
        </span>
        <span className="hidden max-w-[9rem] truncate lg:block">{name}</span>
        <svg viewBox="0 0 16 16" className="size-3.5 shrink-0 text-ink-muted" aria-hidden="true">
          <path fill="currentColor" d="M4 6l4 4 4-4z" />
        </svg>
      </button>

      {open ? (
        <div
          role="menu"
          aria-label={labels.menu}
          className="absolute right-0 z-50 mt-2 w-[13rem] overflow-hidden rounded-md border border-line bg-surface p-1.5 shadow-[var(--shadow-lift)] sm:w-60"
        >
          <div className="border-b border-line/60 px-3 pb-2 pt-1.5">
            <p className="truncate text-sm font-semibold text-ink">{name}</p>
            <p className="truncate text-xs text-ink-muted">{email}</p>
          </div>

          <div className="py-1">
            <Link
              role="menuitem"
              href={`/${locale}/dashboard`}
              className={itemClass}
              onClick={() => setOpen(false)}
            >
              {labels.dashboard}
            </Link>
            <Link
              role="menuitem"
              href={`/${locale}/progress`}
              className={itemClass}
              onClick={() => setOpen(false)}
            >
              {labels.progress}
            </Link>
            <Link
              role="menuitem"
              href={`/${locale}/saved`}
              className={itemClass}
              onClick={() => setOpen(false)}
            >
              {labels.saved}
            </Link>
            <Link
              role="menuitem"
              href={`/${locale}/forum/my`}
              className={itemClass}
              onClick={() => setOpen(false)}
            >
              {labels.myQuestions}
            </Link>
            <Link
              role="menuitem"
              href={`/${locale}/settings`}
              className={itemClass}
              onClick={() => setOpen(false)}
            >
              {labels.settings}
            </Link>
          </div>

          {error ? (
            <p role="alert" className="px-3 py-2 text-xs text-danger-700 dark:text-danger-500">
              {error}
            </p>
          ) : null}

          <div className="border-t border-line/60 pt-1">
            <button
              type="button"
              role="menuitem"
              onClick={signOut}
              disabled={pending}
              className={cn(itemClass, "font-semibold text-danger-700 dark:text-danger-500")}
            >
              {pending ? "…" : labels.signOut}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
