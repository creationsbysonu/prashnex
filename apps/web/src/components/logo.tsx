import Link from "next/link";

export function Logo({ locale, compactMobile = false }: { locale: string; compactMobile?: boolean }) {
  return (
    <Link
      href={`/${locale}`}
      className="inline-flex items-center gap-2.5 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2 focus-visible:ring-offset-page"
      aria-label="Prashnex home"
    >
      <svg
        viewBox="0 0 64 64"
        className="size-9 shrink-0"
        role="img"
        aria-label="Prashnex"
      >
        <rect width="64" height="64" rx="16" className="fill-brand-700 transition-colors dark:fill-brand-600" />
        <path
          d="M19 55 C24 46 26 36 30 25 C32 18 36 13 43 12.5 C51 12 56.5 18 53.5 26 C50.5 34 40 37.5 30 34"
          fill="none"
          className="stroke-brand-50"
          strokeWidth="4.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M20 54.5 C27 57 35 54.5 43 49"
          fill="none"
          className="stroke-brand-50"
          strokeWidth="3.4"
          strokeLinecap="round"
        />
        <circle cx="48.5" cy="12.5" r="2.6" className="fill-brand-300" />
      </svg>
      <span
        className={
          compactMobile
            ? "hidden items-baseline gap-2 sm:flex"
            : "flex items-baseline gap-2"
        }
      >
        <span className="font-display text-[22px] leading-none tracking-[-0.02em] text-ink">
          Prashnex
        </span>
        <span className="hidden text-[9px] font-semibold uppercase tracking-[0.18em] text-ink-muted sm:inline">
          Nepal
        </span>
      </span>
    </Link>
  );
}
