import type { Dictionary } from "@/i18n";

export function SupportNote({ dict, id }: { dict: Dictionary; id?: string }) {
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
        </div>

        <div className="rounded-lg border border-line bg-surface p-6 sm:p-7">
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
          <div className="mt-5 border-t border-line/70 pt-4">
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
              {s.qrTitle}
            </p>
            <img
              src="/esewa-qr.jpeg"
              alt={s.qrAlt}
              width={972}
              height={1513}
              loading="lazy"
              className="mt-3 w-full max-w-[260px] rounded-md border border-line bg-white"
            />
            <p className="mt-2 text-xs leading-6 text-ink-muted">{s.qrNote}</p>
          </div>
          <p className="mt-5 border-t border-line/70 pt-4 text-xs leading-6 text-ink-muted">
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
    </section>
  );
}
