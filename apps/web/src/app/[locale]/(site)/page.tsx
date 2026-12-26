import Link from "next/link";
import { notFound } from "next/navigation";
import { Button } from "@prashnex/ui";
import { getDictionary, isLocale, t } from "@/i18n";
import { apiGet, demoExams } from "@/lib/api";
import type { ExamSummaryDto, NoticeDto } from "@/lib/types";
import { NoticeCard } from "@/components/notice-card";
import { ExamCard } from "@/components/exam-card";
import { SupportNote } from "@/components/support-note";
import { sortByExamOrder } from "@/lib/study-notes";

export default async function LandingPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);

  const [data, noticeData] = await Promise.all([
    apiGet<{ exams: ExamSummaryDto[] }>("/exams"),
    apiGet<{ notices: NoticeDto[] }>("/notices"),
  ]);
  const notices = (noticeData?.notices ?? []).slice(0, 3);
  const exams: ExamSummaryDto[] = sortByExamOrder(
    data?.exams && data.exams.length > 0
      ? data.exams
      : demoExams.map((exam) => ({ ...exam, languages: [...exam.languages] })),
  );

  const steps = [
    { meta: dict.landing.how1Meta, title: dict.landing.how1Title, body: dict.landing.how1Body },
    { meta: dict.landing.how2Meta, title: dict.landing.how2Title, body: dict.landing.how2Body },
    { meta: dict.landing.how3Meta, title: dict.landing.how3Title, body: dict.landing.how3Body },
    { meta: dict.landing.how4Meta, title: dict.landing.how4Title, body: dict.landing.how4Body },
  ];

  return (
    <>
      <section className="border-b border-line">
        <div className="page-container grid gap-12 py-14 sm:py-20 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16 lg:py-24">
          <div>
            <p className="eyebrow">{dict.landing.eyebrow}</p>

            <h1 className="mt-6 font-display text-[clamp(2.9rem,6.4vw,4.9rem)] leading-[0.98] tracking-[-0.035em] text-ink">
              <span className="block">{dict.landing.titleA}</span>
              <span className="block">{dict.landing.titleB}</span>
              <span className="block italic text-brand-700 dark:text-brand-300">
                {dict.landing.titleC}
              </span>
            </h1>

            <p className="mt-6 max-w-xl text-base leading-7 text-ink-muted">
              {dict.landing.subtitle}
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link href={`/${locale}/exams`}>
                <Button size="lg">{dict.landing.ctaPrimary}</Button>
              </Link>
              <Link href={`/${locale}/practice`}>
                <Button size="lg" variant="secondary">
                  {dict.nav.practice}
                </Button>
              </Link>
            </div>

            <ul className="mt-10 flex flex-wrap gap-x-6 gap-y-2 border-t border-line pt-5 text-xs text-ink-muted">
              {[
                dict.landing.trustReviewed,
                dict.landing.trustBilingual,
                dict.landing.trustOffline,
              ].map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>

          <div className="border-t border-line pt-5 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
            <div className="flex items-baseline justify-between gap-4">
              <p className="eyebrow">{dict.exams.title}</p>
              <Link
                href={`/${locale}/exams`}
                className="text-[11px] font-semibold text-ink-muted underline underline-offset-4 hover:text-ink"
              >
                {dict.common.viewAll}
              </Link>
            </div>
            <ol className="mt-4 border-t border-line">
              {exams.map((exam, index) => (
                <li key={exam.slug} className="border-b border-line/70">
                  <Link
                    href={`/${locale}/exams/${exam.slug}`}
                    className="group flex items-baseline gap-3 py-3.5"
                  >
                    <span className="w-5 font-mono text-[10px] tabular-nums text-ink-muted">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-display text-[19px] leading-tight text-ink transition-colors group-hover:text-brand-700 dark:group-hover:text-brand-200">
                        {locale === "ne" && exam.nameNe ? exam.nameNe : exam.name}
                      </span>
                      <span className="mt-0.5 block text-[11px] text-ink-muted">
                        {t(dict.exams.questionsCount, { count: exam.questionCount })}
                      </span>
                    </span>
                    <span
                      className="text-xs text-ink-muted transition-transform group-hover:translate-x-0.5"
                      aria-hidden="true"
                    >
                      →
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section className="border-y border-line bg-surface/60">
        <div className="page-container py-14 sm:py-20">
          <div className="max-w-2xl">
            <p className="eyebrow">{dict.common.appName}</p>
            <h2 className="mt-3 font-display text-3xl leading-[1.08] tracking-[-0.025em] text-ink sm:text-[2.4rem]">
              {dict.landing.getTitle}
            </h2>
            <p className="mt-3 text-sm leading-7 text-ink-muted">{dict.landing.getBody}</p>
          </div>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { title: dict.landing.get1Title, body: dict.landing.get1Body },
              { title: dict.landing.get2Title, body: dict.landing.get2Body },
              { title: dict.landing.get3Title, body: dict.landing.get3Body },
              { title: dict.landing.get4Title, body: dict.landing.get4Body },
              { title: dict.landing.get5Title, body: dict.landing.get5Body },
              { title: dict.landing.get6Title, body: dict.landing.get6Body },
            ].map((item) => (
              <div key={item.title} className="rounded-lg border border-line bg-surface p-5">
                <h3 className="font-display text-lg leading-snug tracking-[-0.015em] text-ink">
                  {item.title}
                </h3>
                <p className="mt-2 text-[13px] leading-6 text-ink-muted">{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="page-container py-14 sm:py-20">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div className="max-w-2xl">
            <p className="eyebrow">{dict.nav.exams}</p>
            <h2 className="mt-3 font-display text-3xl leading-[1.08] tracking-[-0.025em] text-ink sm:text-[2.4rem]">
              {dict.landing.examsTitle}
            </h2>
            <p className="mt-3 text-sm leading-7 text-ink-muted">{dict.landing.examsBody}</p>
          </div>
          <Link
            href={`/${locale}/exams`}
            className="text-xs font-semibold text-brand-800 underline decoration-brand-700/25 underline-offset-4 hover:decoration-brand-700 dark:text-brand-200"
          >
            {dict.common.viewAll} →
          </Link>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {exams.map((exam, index) => (
            <ExamCard key={exam.slug} exam={exam} locale={locale} dict={dict} index={index} />
          ))}
        </div>
      </section>

      <section className="border-y border-line bg-surface/60">
        <div className="page-container py-14 sm:py-20">
          <div className="grid gap-5 lg:grid-cols-[0.85fr_1.15fr] lg:items-end">
            <h2 className="max-w-lg font-display text-3xl leading-[1.08] tracking-[-0.025em] text-ink sm:text-[2.4rem]">
              {dict.landing.howTitle}
            </h2>
            <p className="max-w-xl text-sm leading-7 text-ink-muted lg:justify-self-end">
              {dict.landing.howBody}
            </p>
          </div>

          <ol className="mt-10 grid gap-x-8 gap-y-8 border-t border-line pt-8 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((step, index) => (
              <li key={step.title}>
                <div className="flex items-baseline justify-between gap-3">
                  <span className="font-display text-2xl leading-none text-brand-700 dark:text-brand-300">
                    0{index + 1}
                  </span>
                  <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-muted">
                    {step.meta}
                  </span>
                </div>
                <h3 className="mt-4 font-display text-xl leading-snug tracking-[-0.015em] text-ink">
                  {step.title}
                </h3>
                <p className="mt-2 text-[13px] leading-6 text-ink-muted">{step.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="page-container grid gap-8 py-14 sm:py-20 md:grid-cols-2 md:gap-14">
        <div className="border-t border-line pt-5">
          <h2 className="font-display text-2xl leading-tight tracking-[-0.02em] text-ink">
            {dict.landing.readinessLabel}
          </h2>
          <p className="mt-3 max-w-md text-sm leading-7 text-ink-muted">
            {dict.landing.readinessBody}
          </p>
        </div>
        <div className="border-t border-line pt-5">
          <h2 className="font-display text-2xl leading-tight tracking-[-0.02em] text-ink">
            {dict.landing.networkTitle}
          </h2>
          <p className="mt-3 max-w-md text-sm leading-7 text-ink-muted">
            {dict.landing.networkBody}
          </p>
        </div>
      </section>

      {notices.length > 0 ? (
        <section className="border-y border-line bg-surface/60">
          <div className="page-container py-14 sm:py-20">
            <div className="flex flex-wrap items-end justify-between gap-5">
              <div className="max-w-2xl">
                <p className="eyebrow">{dict.notices.eyebrow}</p>
                <h2 className="mt-3 font-display text-3xl leading-[1.08] tracking-[-0.025em] text-ink sm:text-[2.4rem]">
                  {dict.notices.homeTitle}
                </h2>
                <p className="mt-3 text-sm leading-7 text-ink-muted">{dict.notices.homeBody}</p>
              </div>
              <Link
                href={`/${locale}/notices`}
                className="text-xs font-semibold text-brand-800 underline decoration-brand-700/25 underline-offset-4 hover:decoration-brand-700 dark:text-brand-200"
              >
                {dict.notices.viewAll} →
              </Link>
            </div>
            <div className="mt-7 rounded-lg border border-line bg-surface p-5 sm:p-7">
              {notices.map((notice) => (
                <NoticeCard key={notice.id} notice={notice} dict={dict} compact />
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <SupportNote dict={dict} id="support" />

      <section className="page-container pt-14 sm:pt-20">
        <div className="flex flex-col items-start justify-between gap-6 rounded-lg border border-line bg-surface px-6 py-8 sm:flex-row sm:items-center sm:px-8">
          <div>
            <p className="eyebrow">{dict.common.tagline}</p>
            <h2 className="mt-3 font-display text-2xl leading-tight tracking-[-0.02em] text-ink sm:text-[1.8rem]">
              {dict.landing.finalTitle}
            </h2>
            <p className="mt-2 text-sm text-ink-muted">{dict.landing.finalBody}</p>
          </div>
          <Link href={`/${locale}/exams`} className="shrink-0">
            <Button size="lg">{dict.landing.ctaPrimary}</Button>
          </Link>
        </div>
      </section>
    </>
  );
}
