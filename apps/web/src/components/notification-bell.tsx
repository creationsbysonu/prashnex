"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { cn } from "@prashnex/ui";
import { apiFetch } from "@/lib/client";
import type { NotificationFeedDto, NotificationItemDto } from "@/lib/types";

interface NotificationLabels {
  title: string;
  open: string;
  empty: string;
  markAllRead: string;
  kindNotice: string;
  kindNotes: string;
  kindAccount: string;
  guestHint: string;
}

const GUEST_READ_KEY = "px_read_notifications";
const MAX_GUEST_READ = 200;

function readGuestKeys(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const parsed = JSON.parse(window.localStorage.getItem(GUEST_READ_KEY) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter((value): value is string => typeof value === "string") : [];
  } catch {
    return [];
  }
}

function writeGuestKeys(keys: string[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(GUEST_READ_KEY, JSON.stringify(keys.slice(-MAX_GUEST_READ)));
  } catch {
    // Storage can be full or blocked; unread markers are a convenience only.
  }
}

function BellIcon() {
  return (
    <svg viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5.5 8.2a4.5 4.5 0 0 1 9 0c0 3.2.9 4.4 1.6 5.1H3.9c.7-.7 1.6-1.9 1.6-5.1Z" />
      <path d="M8.2 15.6a2 2 0 0 0 3.6 0" />
    </svg>
  );
}

function formatWhen(value: string, locale: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString(locale === "ne" ? "ne-NP" : "en-US", {
    month: "short",
    day: "numeric",
  });
}

export function NotificationBell({
  locale,
  labels,
}: {
  locale: string;
  labels: NotificationLabels;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotificationItemDto[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [signedIn, setSignedIn] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const applyGuestRead = useCallback((feed: NotificationFeedDto): NotificationFeedDto => {
    if (feed.signedIn) return feed;
    const read = new Set(readGuestKeys());
    const mapped = feed.items.map((item) => ({ ...item, unread: !read.has(item.key) }));
    return {
      ...feed,
      items: mapped,
      unreadCount: mapped.filter((item) => item.unread).length,
    };
  }, []);

  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/v1/notifications", { credentials: "include" });
      if (!response.ok) return;
      const data = applyGuestRead((await response.json()) as NotificationFeedDto);
      setItems(data.items);
      setUnreadCount(data.unreadCount);
      setSignedIn(data.signedIn);
    } catch {
      // The bell is optional; keep the last known state.
    } finally {
      setLoaded(true);
    }
  }, [applyGuestRead]);

  useEffect(() => {
    void load();
    const interval = window.setInterval(() => void load(), 60_000);
    const onFocus = () => void load();
    window.addEventListener("focus", onFocus);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", onFocus);
    };
  }, [load]);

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

  async function markRead(keys: string[]) {
    if (keys.length === 0) return;
    setItems((current) =>
      current.map((item) => (keys.includes(item.key) ? { ...item, unread: false } : item)),
    );
    setUnreadCount((current) => Math.max(0, current - keys.length));
    if (signedIn) {
      try {
        await apiFetch("/notifications/read", {
          method: "POST",
          body: JSON.stringify({ keys }),
        });
      } catch {
        // Reload on the next poll to restore the real state.
      }
      return;
    }
    const read = new Set([...readGuestKeys(), ...keys]);
    writeGuestKeys([...read]);
  }

  async function markAllRead() {
    if (signedIn) {
      try {
        await apiFetch("/notifications/read-all", {
          method: "POST",
          body: JSON.stringify({}),
        });
      } catch {
        // Ignore; the next poll restores state.
      }
      setItems((current) => current.map((item) => ({ ...item, unread: false })));
      setUnreadCount(0);
      return;
    }
    writeGuestKeys([...new Set([...readGuestKeys(), ...items.map((item) => item.key)])]);
    setItems((current) => current.map((item) => ({ ...item, unread: false })));
    setUnreadCount(0);
  }

  const kindLabel = (kind: NotificationItemDto["kind"]) =>
    kind === "notice" ? labels.kindNotice : kind === "notes" ? labels.kindNotes : labels.kindAccount;

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={labels.open}
        title={labels.title}
        className={cn(
          "relative flex size-8 items-center justify-center rounded-md border border-line bg-surface text-ink transition-colors hover:bg-surface-muted",
          open && "bg-surface-muted",
        )}
      >
        <BellIcon />
        {unreadCount > 0 ? (
          <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand-700 px-1 text-[9px] font-bold leading-none text-white">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        ) : null}
      </button>

      {open ? (
        <div
          role="menu"
          aria-label={labels.title}
          className="absolute right-0 z-50 mt-2 w-[19rem] max-w-[calc(100vw-1.5rem)] overflow-hidden rounded-md border border-line bg-surface shadow-[var(--shadow-lift)] sm:w-[22rem]"
        >
          <div className="flex items-center justify-between gap-2 border-b border-line/60 px-3 py-2.5">
            <p className="text-sm font-semibold text-ink">{labels.title}</p>
            {unreadCount > 0 ? (
              <button
                type="button"
                onClick={() => void markAllRead()}
                className="text-[11px] font-semibold text-brand-800 underline decoration-brand-700/30 underline-offset-2 hover:decoration-brand-700 dark:text-brand-200"
              >
                {labels.markAllRead}
              </button>
            ) : null}
          </div>

          <div className="max-h-[26rem] overflow-y-auto">
            {!loaded ? (
              <p className="px-3 py-6 text-center text-xs text-ink-muted">…</p>
            ) : items.length === 0 ? (
              <p className="px-3 py-6 text-center text-xs text-ink-muted">{labels.empty}</p>
            ) : (
              <ul className="divide-y divide-line/60">
                {items.map((item) => (
                  <li key={item.key}>
                    <Link
                      role="menuitem"
                      href={`/${locale}${item.href}`}
                      onClick={() => {
                        setOpen(false);
                        void markRead([item.key]);
                      }}
                      className={cn(
                        "block px-3 py-2.5 transition-colors hover:bg-surface-muted",
                        item.unread && "bg-brand-50/60 dark:bg-white/[0.03]",
                      )}
                    >
                      <div className="flex items-center gap-2">
                        <span className="rounded-sm border border-line px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
                          {kindLabel(item.kind)}
                        </span>
                        {item.unread ? (
                          <span
                            aria-label="Unread"
                            className="size-1.5 rounded-full bg-brand-700 dark:bg-brand-300"
                          />
                        ) : null}
                        <span className="ml-auto shrink-0 text-[10px] text-ink-muted">
                          {formatWhen(item.createdAt, locale)}
                        </span>
                      </div>
                      <p className="mt-1 text-[13px] font-semibold leading-5 text-ink">
                        {item.title}
                      </p>
                      <p className="mt-0.5 line-clamp-2 text-[11.5px] leading-5 text-ink-muted">
                        {item.body}
                      </p>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
          {!signedIn && loaded ? (
            <p className="border-t border-line/60 px-3 py-2 text-[11px] leading-5 text-ink-muted">
              {labels.guestHint}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
