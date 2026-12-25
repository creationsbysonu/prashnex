import Link from "next/link";

export function Logo({ locale }: { locale: string }) {
  return (
    <Link
      href={`/${locale}`}
      className="inline-flex items-center gap-2.5 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2 focus-visible:ring-offset-page"
      aria-label="Prashnex home"
    >
      <span className="grid size-8 place-items-center rounded-sm border border-brand-800 bg-brand-800 font-display text-[17px] leading-none text-[#f8f5ec]">
        P
      </span>
      <span className="flex items-baseline gap-2">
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
