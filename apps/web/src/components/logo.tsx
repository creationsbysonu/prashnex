import Link from "next/link";

export function Logo({ locale }: { locale: string }) {
  return (
    <Link
      href={`/${locale}`}
      className="group inline-flex items-center gap-3 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2 focus-visible:ring-offset-page"
      aria-label="Prashnex home"
    >
      <span className="relative grid size-9 place-items-center rounded-full bg-brand-800 font-display text-lg leading-none text-[#f8f5ec] shadow-[inset_0_1px_0_rgb(255_255_255/0.16),0_8px_20px_-10px_rgb(18_36_28/0.8)] transition-transform duration-300 group-hover:-rotate-3">
        P
        <span
          className="absolute right-0.5 top-0.5 size-1.5 rounded-full bg-accent-300"
          aria-hidden="true"
        />
      </span>
      <span className="flex items-baseline gap-2 max-[399px]:hidden">
        <span className="font-display text-[1.35rem] leading-none tracking-[-0.03em] text-ink">
          Prashnex
        </span>
        <span className="hidden text-[9px] font-semibold uppercase tracking-[0.22em] text-ink-muted sm:block">
          Study
        </span>
      </span>
    </Link>
  );
}
