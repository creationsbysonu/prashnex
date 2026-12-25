"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@prashnex/ui";

export interface NavLink {
  href: string;
  label: string;
  compactHidden?: boolean;
}

function isCurrent(pathname: string | null, href: string) {
  if (!pathname) return false;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function NavLinks({ links, variant }: { links: NavLink[]; variant: "desktop" | "compact" }) {
  const pathname = usePathname();

  return (
    <>
      {links.map((link) => {
        const current = isCurrent(pathname, link.href);
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={current ? "page" : undefined}
            className={cn(
              "font-medium transition-colors hover:text-ink",
              variant === "desktop"
                ? "px-0 py-1.5 text-[13px] underline-offset-[6px]"
                : "whitespace-nowrap rounded-sm px-2.5 py-1.5 text-xs",
              variant === "compact" && link.compactHidden && "hidden sm:inline-flex",
              variant === "compact" && current && "bg-surface-muted text-ink",
              variant === "desktop" && current && "text-ink underline decoration-brand-700/50 decoration-1",
              !current && "text-ink-muted",
            )}
          >
            {link.label}
          </Link>
        );
      })}
    </>
  );
}
