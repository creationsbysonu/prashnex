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
              "rounded-full font-medium transition-colors hover:bg-white/45 hover:text-ink dark:hover:bg-white/5",
              variant === "desktop"
                ? "px-3.5 py-2 text-[13px]"
                : "whitespace-nowrap px-3 py-1.5 text-xs",
              variant === "compact" && link.compactHidden && "hidden sm:inline-flex",
              current ? "bg-white/60 text-ink dark:bg-white/10" : "text-ink-muted",
            )}
          >
            {link.label}
          </Link>
        );
      })}
    </>
  );
}
