import Link from "next/link";
import { Button } from "@prashnex/ui";
import type { Dictionary, Locale } from "@/i18n";
import { DonationPanel, type DonationResult } from "./donation-panel";
import { PaymentLogos } from "./payment-logos";

export function SupportNote({
  dict,
  locale,
  id,
  full = false,
  result,
}: {
  dict: Dictionary;
  locale: Locale;
  id?: string;
  full?: boolean;
  result?: DonationResult;
}) {
  const s = dict.support;
  return (
    <section id={id} className="border-t border-line py-16 sm:py-20">
      <div className="page-container grid gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:items-start">
        <div>
          <p className="eyebrow">{s.eyebrow}</p>
          <h2 className="mt-4 max-w-xl font-display text-3xl leading-[1.08] tracking-[-0.025em] text-ink sm:text-4xl">
            {s.title}
          </h2>
          <p className="mt-4 font-display text-xl italic text-brand-700 dark:text-brand-200">
            {s.snack}
          </p>
          <p className="mt-3 max-w-lg text-sm leading-7 text-ink-muted">{s.body}</p>

          <div className="mt-8 rounded-lg border border-line/70 bg-surface p-5">
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
              {s.paymentLabel}
            </p>
            <a
              href={`mailto:${s.email}?subject=${encodeURIComponent("Prashnex support")}`}
              className="mt-2 inline-block break-all font-display text-xl tracking-[-0.015em] text-ink underline decoration-brand-700/35 underline-offset-4 transition-colors hover:decoration-brand-700 sm:text-2xl"
            >
              {s.email}
            </a>
            <p className="mt-2 text-xs leading-6 text-ink-muted">{s.contactNote}</p>
            <p className="mt-4 border-t border-line/70 pt-4 text-xs leading-6 text-ink-muted">
              {s.hosting}
            </p>
            <a
              href={`mailto:${s.email}?subject=${encodeURIComponent("Prashnex support")}`}
              className="mt-5 inline-flex h-9 items-center justify-center rounded-md border border-brand-800 bg-brand-800 px-4 text-xs font-semibold text-white transition-colors hover:border-brand-700 hover:bg-brand-700"
            >
              {s.cta}
            </a>
          </div>
        </div>

        {full ? (
          <DonationPanel labels={s} locale={locale} result={result} />
        ) : (
          <div className="rounded-lg border border-line bg-surface p-6 sm:p-7">
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
              {s.localTitle}
            </p>
            <p className="mt-2 max-w-md text-sm leading-6 text-ink-muted">{s.summaryNote}</p>
            <PaymentLogos className="mt-4" />
            <Link href={`/${locale}/support`} className="mt-5 inline-flex">
              <Button size="sm">{s.donateCta}</Button>
            </Link>
            <p className="mt-4 border-t border-line/70 pt-4 text-xs leading-6 text-ink-muted">
              {s.secureNote}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
