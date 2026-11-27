import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, Button, Card, Progress } from "@prashnex/ui";
import { getDictionary, isLocale, t } from "@/i18n";
import { apiGet, demoExams } from "@/lib/api";
import type { ExamSummaryDto } from "@/lib/types";
import { ExamCard } from "@/components/exam-card";
import { SampleQuestion } from "@/components/sample-question";
import { StudyAtlas } from "@/components/graphics/study-atlas";
import { AnimatedNumber } from "@/components/motion/animated-number";

export default async function LandingPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);

  const data = await apiGet<{ exams: ExamSummaryDto[] }>("/exams");
  const exams: ExamSummaryDto[] =
    data?.exams && data.exams.length > 0
      ? data.exams
      : demoExams.map((exam) => ({ ...exam, languages: [...exam.languages] }));

  const steps = [
    { title: dict.landing.how1Title, body: dict.landing.how1Body },
    { title: dict.landing.how2Title, body: dict.landing.how2Body },
    { title: dict.landing.how3Title, body: dict.landing.how3Body },
  ];

  return (
    <>
      <section className="hero-glow relative overflow-hidden">
        <div className="page-container grid gap-14 py-16 sm:py-20 lg:grid-cols-[1.02fr_0.98fr] lg:items-center lg:gap-16 lg:py-28">
          <div>
            <p className="eyebrow" data-hero>
              {dict.landing.eyebrow}
            </p>

            <h1
              className="mt-6 text-[clamp(3rem,7.4vw,5.4rem)] leading-[0.98] tracking-[-0.045em] text-ink"
              data-hero
            >
              <span className="block">{dict.landing.titleA}</span>
              <span className="block italic text-brand-700">{dict.landing.titleB}</span>
              <span className="block text-accent-700">{dict.landing.titleC}</span>
            </h1>

            <p className="mt-7 max-w-xl text-base leading-8 text-ink-muted sm:text-lg" data-hero>
              {dict.landing.subtitle}
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row" data-hero>
              <Link href={`/${locale}/exams`}>
                <Button size="lg" fullWidth>
                  {dict.landing.ctaPrimary}
                </Button>
              </Link>
              <Link href={`/${locale}/exams`}>
                <Button size="lg" variant="secondary" fullWidth>
                  {dict.landing.ctaSecondary}
                </Button>
              </Link>
            </div>

            <dl
              className="mt-10 grid gap-4 border-t border-line/60 pt-6 text-[13px] text-ink-muted sm:grid-cols-3"
              data-hero
            >
              {[
                dict.landing.trustReviewed,
                dict.landing.trustBilingual,
                dict.landing.trustOffline,
              ].map((item) => (
                <div key={item} className="flex items-start gap-2.5">
                  <span
                    className="mt-0.5 grid size-4 shrink-0 place-items-center rounded-full border border-brand-700/20 text-[9px] font-bold text-brand-700"
                    aria-hidden="true"
                  >
                    ✓
                  </span>
                  <dd className="leading-5">{item}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="relative mx-auto w-full max-w-xl lg:max-w-none" data-hero>
            <div
              className="absolute left-1/2 top-1/2 w-[138%] max-w-none -translate-x-1/2 -translate-y-1/2 opacity-70 sm:w-[124%] sm:opacity-80"
              aria-hidden="true"
            >
              <StudyAtlas />
            </div>
            <div className="relative">
              <SampleQuestion dict={dict} locale={locale} />
            </div>
          </div>
        </div>
      </section>

      <section className="page-container py-20 sm:py-24">
        <div className="grid gap-6 lg:grid-cols-[0.8fr_1.2fr] lg:items-end" data-reveal>
          <div>
            <p className="eyebrow">{dict.common.tagline}</p>
            <h2 className="mt-4 font-display text-3xl leading-[1.08] tracking-[-0.03em] text-ink sm:text-[2.6rem]">
              {dict.landing.howTitle}
            </h2>
          </div>
          <p className="max-w-xl text-base leading-7 text-ink-muted lg:justify-self-end">
            {dict.landing.howBody}
          </p>
        </div>

        <Card className="mt-9 overflow-hidden p-0" data-reveal>
          <ol className="grid md:grid-cols-3">
            {steps.map((step, index) => (
              <li
                key={step.title}
                className="border-b border-line/55 px-7 py-8 last:border-b-0 md:border-b-0 md:border-r md:last:border-r-0"
              >
                <span className="font-display text-3xl italic text-accent-600" aria-hidden="true">
                  0{index + 1}
                </span>
                <h3 className="mt-6 text-base font-semibold text-ink">{step.title}</h3>
                <p className="mt-2 text-sm leading-6 text-ink-muted">{step.body}</p>
              </li>
            ))}
          </ol>
        </Card>
      </section>

      <section className="page-container py-12 sm:py-16">
        <div className="flex flex-wrap items-end justify-between gap-4" data-reveal>
          <div className="max-w-2xl">
            <p className="eyebrow">{dict.nav.exams}</p>
            <h2 className="mt-4 font-display text-3xl leading-[1.08] tracking-[-0.03em] text-ink sm:text-[2.6rem]">
              {dict.landing.examsTitle}
            </h2>
            <p className="mt-3 text-base leading-7 text-ink-muted">{dict.landing.examsBody}</p>
          </div>
          <Link
            href={`/${locale}/exams`}
            className="rounded-full border border-line/70 px-4 py-2 text-xs font-semibold text-brand-800 transition-colors hover:bg-white/50"
          >
            {dict.common.viewAll} <span aria-hidden="true">→</span>
          </Link>
        </div>

        <div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-4" data-reveal-group>
          {exams.slice(0, 4).map((exam) => (
            <div key={exam.slug} data-reveal-item>
              <ExamCard exam={exam} locale={locale} dict={dict} />
            </div>
          ))}
        </div>
      </section>

      <section className="page-container grid gap-5 py-16 sm:py-20 lg:grid-cols-2">
        <Card className="overflow-hidden p-6 sm:p-9" data-reveal>
          <div className="flex items-start justify-between gap-4">
            <div>
              <Badge tone="accent">{dict.landing.readinessLabel}</Badge>
              <p className="mt-7 font-display text-7xl leading-none tracking-[-0.05em] text-ink">
                <AnimatedNumber value={62} />
              </p>
              <p className="mt-2 text-sm text-ink-muted">{dict.dashboard.readinessScale}</p>
            </div>
          </div>
          <Progress value={62} label={dict.landing.readinessLabel} className="mt-7" tone="accent" />
          <dl className="mt-7 grid grid-cols-3 gap-2.5 text-xs">
            {[
              ["Accuracy", "71%"],
              ["Coverage", "9/12"],
              ["Consistency", "4 wks"],
            ].map(([label, value]) => (
              <div key={label} className="rounded-2xl border border-white/55 bg-white/30 px-3 py-3 dark:border-white/10 dark:bg-white/5">
                <dt className="text-ink-muted">{label}</dt>
                <dd className="mt-1 font-display text-lg text-ink">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-6 text-sm leading-6 text-ink-muted">{dict.landing.readinessBody}</p>
        </Card>

        <Card className="flex flex-col justify-between p-6 sm:p-9" data-reveal>
          <div>
            <Badge tone="brand">PWA · offline-tolerant</Badge>
            <h2 className="mt-6 font-display text-3xl leading-[1.1] tracking-[-0.03em] text-ink">
              {dict.landing.networkTitle}
            </h2>
            <p className="mt-3 text-sm leading-7 text-ink-muted">{dict.landing.networkBody}</p>
            <ul className="mt-6 space-y-3 text-sm text-ink-muted">
              {[
                "Immediate local autosave on every answer",
                "Server-authoritative timer and scoring",
                "Resume after refresh, tab close, or network loss",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <span
                    className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border border-brand-700/15 text-[10px] text-brand-700"
                    aria-hidden="true"
                  >
                    ✓
                  </span>
                  {item}
                </li>
              ))}
            </ul>
          </div>
          <div className="mt-7 rounded-2xl border border-line/50 bg-white/25 px-4 py-3 text-xs leading-5 text-ink-muted dark:bg-white/5">
            {dict.exams.integrityNote}
          </div>
        </Card>
      </section>

      <section className="page-container pb-20" data-reveal>
        <div className="relative overflow-hidden rounded-[2.25rem] border border-brand-950/10 bg-brand-900 px-6 py-12 text-center shadow-[0_30px_80px_-40px_rgb(18_36_28/0.85)] sm:px-10 sm:py-16">
          <div
            className="pointer-events-none absolute inset-0"
            aria-hidden="true"
            style={{
              background:
                "radial-gradient(32rem 20rem at 50% -10%, rgb(255 253 248 / 0.14), transparent 70%), radial-gradient(24rem 18rem at 100% 110%, rgb(179 113 68 / 0.22), transparent 70%)",
            }}
          />
          <div className="relative">
            <p className="font-display text-xs uppercase tracking-[0.22em] text-brand-200">
              {dict.common.tagline}
            </p>
            <h2 className="mx-auto mt-5 max-w-2xl font-display text-3xl leading-[1.06] tracking-[-0.03em] text-[#f8f5ec] sm:text-[2.75rem]">
              {dict.landing.finalTitle}
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-7 text-brand-100/80">
              {dict.landing.finalBody}
            </p>
            <div className="mt-7 flex justify-center">
              <Link href={`/${locale}/exams`}>
                <Button
                  size="lg"
                  className="bg-[#f8f5ec] text-brand-900 shadow-none hover:bg-white"
                >
                  {dict.landing.ctaPrimary}
                </Button>
              </Link>
            </div>
            <p className="mt-4 text-xs text-brand-200/80">
              {t(dict.exams.questionsCount, { count: 28 })} · {dict.common.free}
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
