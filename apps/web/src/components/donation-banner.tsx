import Link from "next/link";
import type { Dictionary } from "@/i18n";

export function DonationBanner({ locale, dict }: { locale: string; dict: Dictionary }) {
  const s = dict.support;
  return (
    <aside
      aria-label={s.eyebrow}
      className="border-t border-brand-800/15 bg-brand-800 text-white dark:border-white/10 dark:bg-brand-950"
    >
      <div className="page-container flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2">
        <p className="min-w-0 text-[11.5px] leading-5 sm:text-xs">
          <span className="font-semibold">{s.title}</span>{" "}
          <span className="italic text-brand-100">{s.snack}</span>{" "}
          <span className="hidden text-brand-100/90 md:inline">{s.body}</span>
        </p>
        <Link
          href={`/${locale}/support`}
          className="shrink-0 rounded-md border border-white/30 px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-white transition-colors hover:bg-white/10"
        >
          {s.bannerCta}
        </Link>
      </div>
    </aside>
  );
}
