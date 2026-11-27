import Link from "next/link";
import type { Dictionary } from "@/i18n";
import { t } from "@/i18n";
import { Logo } from "./logo";

export function SiteFooter({ locale, dict }: { locale: string; dict: Dictionary }) {
  return (
    <footer className="mt-24 px-3 pb-6 sm:px-4 sm:pb-8">
      <div className="page-container">
        <div className="glass-panel rounded-[2rem] px-6 py-9 sm:px-9 sm:py-11">
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
            <div>
              <Logo locale={locale} />
              <p className="mt-4 max-w-xs text-sm leading-6 text-ink-muted">
                {dict.footer.tagline}
              </p>
              <p className="mt-3 text-xs leading-5 text-ink-muted" lang="ne">
                {dict.footer.languageNote}
              </p>
            </div>

            <div>
              <h2 className="text-[10px] font-semibold uppercase tracking-[0.18em] text-ink-muted">
                {dict.footer.product}
              </h2>
              <ul className="mt-4 space-y-2.5 text-sm">
                <li>
                  <Link className="text-ink/80 transition-colors hover:text-ink" href={`/${locale}/exams`}>
                    {dict.footer.exams}
                  </Link>
                </li>
                <li>
                  <Link className="text-ink/80 transition-colors hover:text-ink" href={`/${locale}/features`}>
                    {dict.footer.features}
                  </Link>
                </li>
                <li>
                  <Link className="text-ink/80 transition-colors hover:text-ink" href={`/${locale}/pricing`}>
                    {dict.footer.pricing}
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h2 className="text-[10px] font-semibold uppercase tracking-[0.18em] text-ink-muted">
                {dict.footer.company}
              </h2>
              <ul className="mt-4 space-y-2.5 text-sm">
                <li>
                  <Link className="text-ink/80 transition-colors hover:text-ink" href={`/${locale}/about`}>
                    {dict.footer.about}
                  </Link>
                </li>
                <li>
                  <Link className="text-ink/80 transition-colors hover:text-ink" href={`/${locale}/contact`}>
                    {dict.footer.contact}
                  </Link>
                </li>
                <li>
                  <Link className="text-ink/80 transition-colors hover:text-ink" href={`/${locale}/help`}>
                    {dict.footer.help}
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h2 className="text-[10px] font-semibold uppercase tracking-[0.18em] text-ink-muted">
                {dict.footer.legal}
              </h2>
              <ul className="mt-4 space-y-2.5 text-sm">
                <li>
                  <Link className="text-ink/80 transition-colors hover:text-ink" href={`/${locale}/legal/terms`}>
                    {dict.footer.terms}
                  </Link>
                </li>
                <li>
                  <Link className="text-ink/80 transition-colors hover:text-ink" href={`/${locale}/legal/privacy`}>
                    {dict.footer.privacy}
                  </Link>
                </li>
                <li>
                  <Link className="text-ink/80 transition-colors hover:text-ink" href={`/${locale}/legal/cookies`}>
                    {dict.footer.cookies}
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2 px-2 py-4 text-[11px] text-ink-muted sm:flex-row sm:items-center sm:justify-between">
          <p>{t(dict.footer.rights, { year: new Date().getFullYear() })}</p>
          <p className="font-display tracking-wide">{dict.common.tagline}</p>
        </div>
      </div>
    </footer>
  );
}
