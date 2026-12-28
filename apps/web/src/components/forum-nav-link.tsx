"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@prashnex/ui";

export function ForumNavLink({ href, label }: { href: string; label: string }) {
  const pathname = usePathname();
  const active = pathname === href || pathname.startsWith(`${href}/`);

  return (
    <Link
      href={href}
      aria-label={label}
      title={label}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex size-8 items-center justify-center rounded-md border border-line bg-surface text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink",
        active && "bg-surface-muted text-ink",
      )}
    >
      <svg
        viewBox="0 0 20 20"
        className="size-4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M3.2 5.2a1.7 1.7 0 0 1 1.7-1.7h7.2a1.7 1.7 0 0 1 1.7 1.7v4.4a1.7 1.7 0 0 1-1.7 1.7H8.3L5.2 13.5v-2.2h-.3a1.7 1.7 0 0 1-1.7-1.7V5.2Z" />
        <path d="M15.8 8.1h.3a1.7 1.7 0 0 1 1.7 1.7v3.4a1.7 1.7 0 0 1-1.7 1.7h-.2v1.7l-2.4-1.7h-2.6" />
      </svg>
    </Link>
  );
}
