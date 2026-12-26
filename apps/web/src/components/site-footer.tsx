import Link from "next/link";
import type { Dictionary } from "@/i18n";
import { t } from "@/i18n";
import { Logo } from "./logo";

export function SiteFooter({ locale, dict }: { locale: string; dict: Dictionary }) {
  const linkClass = "text-sm text-ink-muted transition-colors hover:text-ink";
  return (
    <footer className="mt-24 border-t border-line bg-surface/70">
      <div className="page-container py-12">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1fr_1fr]">
          <div>
            <Logo locale={locale} />
            <p className="mt-4 max-w-xs text-sm leading-6 text-ink-muted">{dict.footer.tagline}</p>
            <p className="mt-2 text-xs leading-5 text-ink-muted" lang="ne">
              {dict.footer.languageNote}
            </p>
          </div>

          <div>
            <h2 className="text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-muted">
              {dict.footer.product}
            </h2>
            <ul className="mt-4 space-y-2.5">
              <li>
                <Link className={linkClass} href={`/${locale}/exams`}>
                  {dict.footer.exams}
                </Link>
              </li>
              <li>
                <Link className={linkClass} href={`/${locale}/notes`}>
                  {dict.nav.notes}
                </Link>
              </li>
              <li>
                <Link className={linkClass} href={`/${locale}/features`}>
                  {dict.footer.features}
                </Link>
              </li>
              <li>
                <Link className={linkClass} href={`/${locale}/pricing`}>
                  {dict.footer.pricing}
                </Link>
              </li>
              <li>
                <Link className={linkClass} href={`/${locale}/notices`}>
                  {dict.footer.notices}
                </Link>
              </li>
              <li>
                <Link className={linkClass} href={`/${locale}/vocab`}>
                  {dict.nav.vocab}
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-muted">
              {dict.footer.company}
            </h2>
            <ul className="mt-4 space-y-2.5">
              <li>
                <Link className={linkClass} href={`/${locale}/about`}>
                  {dict.footer.about}
                </Link>
              </li>
              <li>
                <Link className={linkClass} href={`/${locale}/contact`}>
                  {dict.footer.contact}
                </Link>
              </li>
              <li>
                <Link className={linkClass} href={`/${locale}/help`}>
                  {dict.footer.help}
                </Link>
              </li>
              <li>
                <Link className={linkClass} href={`/${locale}/security`}>
                  {dict.footer.security}
                </Link>
              </li>
              <li>
                <Link className={linkClass} href={`/${locale}/support`}>
                  {dict.support.footerLink}
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-muted">
              {dict.footer.legal}
            </h2>
            <ul className="mt-4 space-y-2.5">
              <li>
                <Link className={linkClass} href={`/${locale}/legal/terms`}>
                  {dict.footer.terms}
                </Link>
              </li>
              <li>
                <Link className={linkClass} href={`/${locale}/legal/privacy`}>
                  {dict.footer.privacy}
                </Link>
              </li>
              <li>
                <Link className={linkClass} href={`/${locale}/legal/cookies`}>
                  {dict.footer.cookies}
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 rounded-lg border border-line/70 bg-surface px-5 py-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-sm font-semibold text-ink">{dict.footer.adminTitle}</h2>
            <p className="mt-1 text-xs leading-5 text-ink-muted">{dict.footer.adminBody}</p>
          </div>
          <a
            href="/admin"
            className="inline-flex h-9 shrink-0 items-center rounded-md border border-line bg-white px-4 text-xs font-semibold text-ink transition-colors hover:border-brand-700 hover:text-brand-800 dark:bg-white/5 dark:hover:text-brand-200"
          >
            {dict.footer.adminLogin} →
          </a>
        </div>

        <div className="mt-10 grid gap-5 border-t border-line/70 pt-7 sm:grid-cols-[1.1fr_1fr] sm:gap-10">
          <div>
            <h2 className="font-display text-xl tracking-[-0.015em] text-ink">
              {dict.support.footerTitle}
            </h2>
            <p className="mt-1.5 text-sm leading-6 text-ink-muted">{dict.support.footerBody}</p>
            <Link
              href={`/${locale}/support`}
              className="mt-2 inline-flex text-xs font-semibold text-brand-800 underline decoration-brand-700/30 underline-offset-4 hover:decoration-brand-700 dark:text-brand-200"
            >
              {dict.support.readMore}
            </Link>
          </div>
          <div className="text-xs leading-6 text-ink-muted">
            <p>{dict.support.hosting}</p>
            <p className="mt-2">
              <a
                href={`mailto:${dict.support.email}`}
                className="font-semibold text-ink underline decoration-line underline-offset-4 hover:decoration-brand-700"
              >
                {dict.support.email}
              </a>
            </p>
          </div>
        </div>

        <div className="mt-8 flex flex-col gap-2 border-t border-line/70 pt-5 text-[11px] text-ink-muted sm:flex-row sm:items-center sm:justify-between">
          <p>{t(dict.footer.rights, { year: new Date().getFullYear() })}</p>
          <p className="font-display tracking-wide">{dict.common.tagline}</p>
        </div>
      </div>
    </footer>
  );
}
