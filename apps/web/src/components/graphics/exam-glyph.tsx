import { cn } from "@prashnex/ui";

/**
 * Bespoke exam emblems drawn on a shared 64-unit grid.
 * They are intentionally abstract: no flags, landmarks or generic stock icons.
 */
export function ExamGlyph({ slug, className }: { slug: string; className?: string }) {
  const accent = <circle cx="48" cy="15" r="3.2" className="fill-accent-500" />;

  return (
    <svg
      viewBox="0 0 64 64"
      className={cn("size-8 text-brand-700 dark:text-brand-300", className)}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {slug === "loksewa" ? (
        <>
          <path d="M12 47h40M14 41h36" opacity="0.35" />
          <path d="M16 34h8v7h-8zM28 25h8v16h-8zM40 16h8v25h-8z" />
          <path d="m18 19 4-4 4 4M22 15v9" />
          {accent}
        </>
      ) : null}

      {slug === "computer-engineering" ? (
        <>
          <rect x="20" y="20" width="24" height="24" rx="4" />
          <rect x="28" y="28" width="8" height="8" rx="1.5" opacity="0.55" />
          <path d="M26 20v-6M38 20v-6M26 50v-6M38 50v-6M20 26h-6M20 38h-6M50 26h-6M50 38h-6" />
          <path d="M31 32h2M31 36h4" opacity="0.65" />
          {accent}
        </>
      ) : null}

      {slug === "gre" ? (
        <>
          <circle cx="31" cy="33" r="18" />
          <circle cx="31" cy="33" r="2.4" opacity="0.7" />
          <path d="M31 15v4M31 47v4M13 33h4M45 33h4" opacity="0.45" />
          <path d="m39 23-4 10-8 8 5-11 7-7Z" />
          {accent}
        </>
      ) : null}

      {slug === "toefl" ? (
        <>
          <path d="M13 36c5-10 11-10 16 0s11 10 16 0 8-6 8-6" opacity="0.4" />
          <path d="M18 32v9M24 25v20M30 29v12M36 21v26M42 27v14M48 33v5" />
          <path d="M14 13h26a7 7 0 0 1 7 7v1" opacity="0.45" />
          {accent}
        </>
      ) : null}

      {slug === "nec-license" ? (
        <>
          <path d="M32 10l15 6v11c0 10-6 18-15 22-9-4-15-12-15-22V16l15-6Z" />
          <path d="M25 31l5 5 9-11" />
          <path d="M23 51h18" opacity="0.45" />
          {accent}
        </>
      ) : null}

      {!["loksewa", "computer-engineering", "gre", "toefl", "nec-license"].includes(slug) ? (
        <>
          <circle cx="32" cy="32" r="17" opacity="0.35" />
          <circle cx="32" cy="32" r="9" />
          <path d="M32 9v7M32 48v7M9 32h7M48 32h7" opacity="0.55" />
          {accent}
        </>
      ) : null}
    </svg>
  );
}
