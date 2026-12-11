import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, Button, Card, Progress } from "@prashnex/ui";
import { getDictionary, isLocale, t } from "@/i18n";
import { apiGet, demoExams } from "@/lib/api";
import type { ExamSummaryDto } from "@/lib/types";
import { ExamCard } from "@/components/exam-card";
import { HeroFlourish } from "@/components/graphics/hero-flourish";
import { FootstepTrail } from "@/components/graphics/footstep-trail";
import { AnimatedNumber } from "@/components/motion/animated-number";
import { LottiePlayer } from "@/components/motion/lottie-player";
import trailBeacon from "@/components/motion/animations/trail-beacon.json";

export default async function LandingPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);

  const data = await apiGet<{ exams: ExamSummaryDto[] }>("/exams");
  const exams: ExamSummaryDto[] =
    data?.exams && data.exams.length > 0
      ? data.exams
      : demoExams.map((exam) => ({ ...exam, languages: [...exam.languages] }));

  const steps = [
    { meta: dict.landing.how1Meta, title: dict.landing.how1Title, body: dict.landing.how1Body },
    { meta: dict.landing.how2Meta, title: dict.landing.how2Title, body: dict.landing.how2Body },
    { meta: dict.landing.how3Meta, title: dict.landing.how3Title, body: dict.landing.how3Body },
    { meta: dict.landing.how4Meta, title: dict.landing.how4Title, body: dict.landing.how4Body },
  ];

  return (
    <>
      <section className="hero-glow relative overflow-hidden" data-draw-scope>
        <div className="page-container py-16 sm:py-20 lg:py-28">
          <div className="mx-auto max-w-3xl text-center">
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

            <div data-hero>
              <HeroFlourish />
            </div>

            <p className="mx-auto mt-6 max-w-2xl text-base leading-8 text-ink-muted sm:text-lg" data-hero>
              {dict.landing.subtitle}
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center" data-hero>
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
              className="mx-auto mt-10 grid max-w-2xl gap-4 border-t border-line/60 pt-6 text-left text-[13px] text-ink-muted sm:grid-cols-3"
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
        </div>
      </section>

      <section
        className="relative overflow-hidden border-y border-line/40 bg-white/25 py-20 sm:py-28 dark:bg-white/[0.02]"
        data-draw-scope
      >
                <div
          className="pointer-events-none absolute -right-16 top-10 -z-10 h-72 w-72 rounded-full bg-brand-200/30 blur-3xl dark:bg-brand-700/15"
          data-parallax="36"
          aria-hidden="true"
        />


        <div className="page-container">
          <div className="grid gap-5 lg:grid-cols-[0.95fr_1.05fr] lg:items-end" data-reveal>
            <h2 className="max-w-xl font-display text-3xl leading-[1.06] tracking-[-0.035em] text-ink sm:text-[2.8rem]">
              {dict.landing.howTitle}
            </h2>
            <p className="max-w-xl text-base leading-7 text-ink-muted lg:justify-self-end">
              {dict.landing.howBody}
            </p>
          </div>

          <div className="relative mt-14 sm:mt-20 lg:mt-24">
            <FootstepTrail />
            <div
              className="pointer-events-none absolute right-2 top-2 hidden opacity-80 lg:block"
              data-parallax="16"
            >
              <LottiePlayer
                animationData={trailBeacon}
                className="size-32 dark:brightness-150"
                loop
                label="Animated waypoint beacon marking the study route"
              />
            </div>

            <ol className="relative space-y-24 sm:space-y-32 lg:space-y-40">
              {steps.map((step, index) => (
                <li
                  key={step.title}
                  data-draw-node
                  data-drawn="true"
                  className="group relative pl-14 sm:pl-24 lg:grid lg:grid-cols-2 lg:items-start lg:gap-20 lg:pl-0"
                >
                  <span
                    className="absolute left-0 top-0 z-10 grid size-8 place-items-center rounded-full border border-line/80 bg-page text-[11px] font-semibold text-ink-muted shadow-[0_0_0_7px_var(--color-page),0_2px_10px_-6px_rgb(18_36_28/0.5)] transition-all duration-500 group-data-[drawn=true]:border-brand-700 group-data-[drawn=true]:bg-brand-700 group-data-[drawn=true]:text-[#f8f5ec] group-data-[drawn=true]:shadow-[0_0_0_7px_var(--color-page),0_10px_24px_-14px_rgb(18_36_28/0.9)] lg:left-1/2 lg:-translate-x-1/2"
                    aria-hidden="true"
                  >
                    0{index + 1}
                  </span>
                  <div
                    className={
                      index % 2 === 0
                        ? "lg:col-start-1 lg:pr-14 lg:text-right"
                        : "lg:col-start-2 lg:pl-14"
                    }
                  >
                    <p
                      className={`flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-accent-600 group-data-[drawn=true]:text-accent-700 dark:text-accent-300 dark:group-data-[drawn=true]:text-accent-200 ${
                        index % 2 === 0 ? "lg:justify-end" : ""
                      }`}
                    >
                      <span
                        className="h-px w-6 bg-current opacity-50 transition-[width] duration-500 group-data-[drawn=true]:w-10"
                        aria-hidden="true"
                      />
                      {step.meta}
                    </p>
                    <h3 className="mt-3 font-display text-xl leading-snug tracking-[-0.02em] text-ink sm:text-2xl">
                      {step.title}
                    </h3>
                    <p className="mt-2 max-w-md text-sm leading-7 text-ink-muted lg:inline-block">
                      {step.body}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* A sideways-scrolling route band: the exams drift past as the section crosses the viewport. */}
      <section className="relative overflow-hidden border-y border-brand-950/15 bg-brand-950 py-5 text-[#f8f5ec]">
        <div
          className="pointer-events-none absolute inset-y-0 left-0 z-10 w-24 bg-gradient-to-r from-brand-950 via-brand-950/80 to-transparent sm:w-36"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-y-0 right-0 z-10 w-24 bg-gradient-to-l from-brand-950 via-brand-950/80 to-transparent sm:w-36"
          aria-hidden="true"
        />
        <div className="flex w-max items-center gap-7 pr-7" data-scroll-x="150" aria-hidden="true">
          {[0, 1].map((pass) =>
            exams.slice(0, 4).map((exam) => (
              <span key={`${pass}-${exam.slug}`} className="flex items-center gap-7 whitespace-nowrap">
                <span className="font-display text-sm tracking-[-0.01em] text-[#f8f5ec]/90 sm:text-base">
                  {locale === "ne" && exam.nameNe ? exam.nameNe : exam.name}
                </span>
                <span className="h-px w-10 bg-[#f8f5ec]/25" />
                <span className="text-[10px] uppercase tracking-[0.22em] text-brand-200/80">
                  {t(dict.exams.questionsCount, { count: exam.questionCount })}
                </span>
                <span className="text-accent-300">◆</span>
              </span>
            )),
          )}
        </div>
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
              <div
                key={label}
                className="rounded-2xl border border-white/55 bg-white/30 px-3 py-3 dark:border-white/10 dark:bg-white/5"
              >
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
