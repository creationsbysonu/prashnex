import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { CSSProperties } from "react";
import { formatNumber, getDictionary, isLocale, t } from "@/i18n";
import { apiGet, getSessionUser } from "@/lib/api";
import type { DashboardDto, RecommendationDto } from "@/lib/types";
import { isNotesFirstExam, mockTestsComingSoon, sortByExamOrder } from "@/lib/study-notes";
import { AnimatedNumber } from "@/components/motion/animated-number";
import { GoalCard } from "@/components/dashboard/goal-card";
import { VocabCard } from "@/components/dashboard/vocab-card";
import { DailyChallengeCard } from "@/components/dashboard/daily-challenge-card";
import { privatePageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return privatePageMetadata(locale, "Dashboard | Prashnex");
}

function recommendationHref(
  recommendation: RecommendationDto,
  locale: string,
  fallbackExam: string,
  mocksComingSoon: boolean,
): string {
  const examSlug = recommendation.examSlug ?? fallbackExam;
  switch (recommendation.code) {
    case "diagnostic":
      return `/${locale}/practice?exam=${examSlug}&mode=diagnostic`;
    case "review_mistakes":
    case "spaced_review":
      return `/${locale}/practice?mode=mistakes${fallbackExam ? `&exam=${fallbackExam}` : ""}`;
    case "weak_topic":
      return `/${locale}/practice?mode=topic&exam=${examSlug}&topic=${recommendation.topicId ?? ""}`;
    case "study_notes":
      return `/${locale}/exams/${examSlug}#notes`;
    case "exam_countdown":
      return mocksComingSoon
        ? `/${locale}/exams/${examSlug}#mock-tests`
        : `/${locale}/practice?exam=${examSlug}&mode=mock`;
    default:
      return `/${locale}/practice?exam=${examSlug}`;
  }
}

const primaryAction =
  "inline-flex h-9 items-center justify-center border border-[var(--exam-accent)] bg-[var(--exam-accent)] px-4 text-[12px] font-semibold text-white transition-colors hover:border-[var(--exam-accent-dark)] hover:bg-[var(--exam-accent-dark)]";
const secondaryAction =
  "inline-flex h-8 items-center justify-center border border-[#b9b9b3] bg-[#f7f7f3] px-3 text-[11.5px] font-semibold text-[#1f2937] transition-colors hover:bg-[#ecece6]";
const ghostLink = "text-[11.5px] font-semibold text-[var(--exam-accent)] hover:text-[var(--exam-accent-dark)]";
const panel = "border border-[#cfcfc8] bg-white";
const panelHeading =
  "border-b border-[#e7e7e1] bg-[#fafaf7] px-4 py-2.5 text-[10px] font-semibold uppercase tracking-[0.15em] text-[#6b7280]";

export default async function DashboardPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);

  const me = await getSessionUser();
  if (!me) {
    redirect(`/${locale}/sign-in?returnTo=${encodeURIComponent(`/${locale}/dashboard`)}`);
  }
  if (!me.onboardingCompleted) {
    redirect(`/${locale}/onboarding`);
  }

  const data = await apiGet<DashboardDto>("/learning/dashboard");
  if (!data) {
    return (
      <div className="page-container py-12">
        <div className="border border-[#b3261e]/30 bg-[#fdf3f2] px-4 py-3 text-sm text-[#b3261e]">
          <p className="font-semibold">{dict.common.error}</p>
          <Link href={`/${locale}/dashboard`} className="mt-1 inline-block underline">
            {dict.common.retry}
          </Link>
        </div>
      </div>
    );
  }

  const primaryExam = data.exams[0];
  const examSlug = primaryExam?.slug ?? "";
  const notesFirst = isNotesFirstExam(examSlug);
  const mocksComingSoon = mockTestsComingSoon(examSlug);
  const target = primaryExam?.daysUntilTarget;
  const exam =
    examSlug.startsWith("toefl")
      ? "toefl"
      : examSlug.startsWith("gre")
        ? "gre"
        : examSlug.startsWith("nec")
          ? "nec"
          : "generic";
  const brand =
    exam === "toefl" ? "TOEFL iBT" : exam === "gre" ? "GRE" : exam === "nec" ? "NEC License" : "PRASHNEX";
  const examVars = {
    "--exam-accent":
      exam === "toefl" ? "#0072bc" : exam === "nec" ? "#8f1d3a" : "#1e5aa8",
    "--exam-accent-dark":
      exam === "toefl" ? "#005c98" : exam === "nec" ? "#72162e" : "#174a8b",
    "--exam-bar": exam === "toefl" ? "#0b3f63" : exam === "nec" ? "#4a1024" : "#1f2f4d",
  } as CSSProperties;

  return (
    <div
      className="bg-[#f1f1ed] text-[#111827]"
      style={{ ...examVars, fontFamily: "Arial, 'Helvetica Neue', Helvetica, sans-serif" }}
    >
      <div className="mx-auto w-full max-w-[1180px] px-4 py-6 sm:px-6 sm:py-8">
        {/* ETS-style masthead */}
        <header className={panel} data-hero>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 bg-[var(--exam-bar)] px-4 py-3 text-white sm:px-5">
            <div className="flex items-baseline gap-2">
              <span className="text-[17px] font-bold tracking-[0.14em]">{brand}</span>
              <span className="hidden text-[10px] uppercase tracking-[0.16em] text-white/65 sm:inline">
                {exam === "toefl"
                  ? "Practice Test"
                  : exam === "gre"
                    ? "General Test"
                    : exam === "nec"
                      ? "Licence Exam"
                      : dict.common.appName}
              </span>
            </div>
            <span className="h-4 w-px bg-white/25" aria-hidden="true" />
            <p className="text-[12px] text-white/90">{dict.dashboard.subheading}</p>
            <Link
              href={
                notesFirst
                  ? `/${locale}/exams/${examSlug}#notes`
                  : `/${locale}/practice?exam=${examSlug}`
              }
              className="ml-auto inline-flex h-8 items-center border border-white/45 px-3 text-[11.5px] font-semibold text-white transition-colors hover:bg-white/10"
            >
              {notesFirst ? dict.exams.studyNotes : dict.common.startPractice}
            </Link>
          </div>
          <div className="flex flex-wrap items-start justify-between gap-4 px-4 py-5 sm:px-5">
            <div>
              <h1
                className="text-[26px] font-bold leading-tight tracking-[-0.015em] text-[#111827] sm:text-[30px]"
                style={{ fontFamily: "inherit" }}
              >
                {t(dict.dashboard.greeting, { name: data.learner.displayName })}
              </h1>
              <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px]">
                {sortByExamOrder(data.exams).map((item) => (
                  <span
                    key={item.slug}
                    className={
                      item.isPrimary
                        ? "border border-[var(--exam-accent)]/40 bg-[#eef4fb] px-2 py-0.5 font-semibold text-[var(--exam-accent)]"
                        : "border border-[#d6d6cf] bg-white px-2 py-0.5 font-semibold text-[#4b5563]"
                    }
                  >
                    {locale === "ne" && item.nameNe ? item.nameNe : item.name}
                  </span>
                ))}
                {primaryExam?.targetExamDate ? (
                  <span className="text-[#6b7280]">
                    {dict.dashboard.targetDate}:{" "}
                    {target !== null
                      ? t(dict.dashboard.daysLeft, { days: target })
                      : primaryExam.targetExamDate}
                  </span>
                ) : (
                  <span className="text-[#6b7280]">{dict.dashboard.noTarget}</span>
                )}
              </div>
            </div>
          </div>
        </header>

        {data.streak.days === 0 ? (
          <div
            className="mt-4 border border-[#b47c32]/30 bg-[#fdf6e8] px-4 py-3 text-[12px] text-[#8a5a1f]"
            data-reveal
          >
            <p className="font-semibold">{dict.dashboard.streakNudge}</p>
            <p className="mt-0.5 flex flex-wrap items-center gap-2">
              {dict.dashboard.streakNudgeBody}
              <Link
                href={`/${locale}/practice?exam=${examSlug}&mode=quick`}
                className="font-semibold underline"
              >
                {dict.common.startPractice}
              </Link>
            </p>
          </div>
        ) : null}

        <section aria-label={dict.dashboard.quickTitle} className="mt-4" data-reveal>
          <div className="flex flex-wrap items-center gap-2 border border-[#cfcfc8] bg-white px-4 py-3">
            <h2 className="mr-2 text-[9.5px] font-semibold uppercase tracking-[0.15em] text-[#6b7280]">
              {dict.dashboard.quickTitle}
            </h2>
            {[
              { label: dict.dashboard.quickDiagnostic, mode: "diagnostic" },
              { label: dict.dashboard.quickSet, mode: "quick" },
              { label: dict.dashboard.quickMistakes, mode: "mistakes" },
              { label: dict.dashboard.quickMock, mode: "mock" },
            ].map((action) => {
              const soon = mocksComingSoon && action.mode === "mock";
              return (
                <Link
                  key={action.mode}
                  href={
                    soon
                      ? `/${locale}/exams/${examSlug}#mock-tests`
                      : `/${locale}/practice?exam=${examSlug}&mode=${action.mode}`
                  }
                  className={secondaryAction}
                >
                  {soon ? `${action.label} · ${dict.exams.mockComingSoon}` : action.label}
                </Link>
              );
            })}
          </div>
        </section>

        {data.dailyChallenge.enabled ? (
          <div className="mt-4" data-reveal>
            <DailyChallengeCard
              locale={locale}
              challenge={data.dailyChallenge}
              questionsLabel={dict.common.questions}
              errorLabel={dict.common.error}
              labels={{
                title: dict.dashboard.dailyTitle,
                body: dict.dashboard.dailyBody,
                start: dict.dashboard.dailyStart,
                resume: dict.dashboard.dailyResume,
                completed: dict.dashboard.dailyCompleted,
                score: dict.dashboard.dailyScore,
                meta: dict.dashboard.dailyMeta,
              }}
            />
          </div>
        ) : null}

        {data.continueAttempt ? (
          <div
            className="mt-4 flex flex-wrap items-center justify-between gap-4 border border-[var(--exam-accent)]/35 bg-white px-4 py-4 sm:px-5"
            data-reveal
          >
            <div className="min-w-0 flex-1">
              <p className="text-[9.5px] font-semibold uppercase tracking-[0.15em] text-[var(--exam-accent)]">
                {dict.dashboard.continueTitle}
              </p>
              <p className="mt-1 text-[12.5px] text-[#4b5563]">
                {t(dict.dashboard.continueBody, {
                  answered: data.continueAttempt.answeredQuestions ?? 0,
                  count: data.continueAttempt.totalQuestions,
                  mode: data.continueAttempt.mode.toLowerCase().replace("_", " "),
                })}
              </p>
              <div
                className="mt-2 h-1.5 w-full max-w-xs bg-[#ecece6]"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={data.continueAttempt.totalQuestions}
                aria-valuenow={data.continueAttempt.answeredQuestions ?? 0}
                aria-label={dict.dashboard.continueTitle}
              >
                <div
                  className="h-full bg-[var(--exam-accent)]"
                  style={{
                    width: `${Math.min(
                      100,
                      Math.round(
                        ((data.continueAttempt.answeredQuestions ?? 0) * 100) /
                          Math.max(1, data.continueAttempt.totalQuestions),
                      ),
                    )}%`,
                  }}
                />
              </div>
            </div>
            <Link
              href={`/${locale}/practice/session/${data.continueAttempt.id}`}
              className={primaryAction}
            >
              {dict.dashboard.resume}
            </Link>
          </div>
        ) : null}

        <div className="mt-4 grid gap-4 lg:grid-cols-[1.35fr_0.65fr]" data-reveal>
          <div className="space-y-4">
            {data.recommendations.length > 0 ? (
              <section aria-labelledby="recommended-heading" className={panel}>
                <h2 id="recommended-heading" className={panelHeading}>
                  {dict.dashboard.recommended}
                </h2>
                <div className="divide-y divide-[#eeeeea]">
                  {data.recommendations.slice(0, 3).map((recommendation) => (
                    <div
                      key={`${recommendation.code}-${recommendation.topicId ?? ""}`}
                      className="flex flex-wrap items-start justify-between gap-3 px-4 py-3.5"
                    >
                      <div className="max-w-lg">
                        <h3 className="text-[13.5px] font-semibold text-[#111827]">
                          {recommendation.title}
                        </h3>
                        <p className="mt-0.5 text-[12px] leading-5 text-[#4b5563]">
                          {recommendation.description}
                        </p>
                      </div>
                      <Link
                        href={recommendationHref(recommendation, locale, examSlug, mocksComingSoon)}
                        className={secondaryAction}
                      >
                        {dict.common.startPractice}
                      </Link>
                    </div>
                  ))}
                </div>
              </section>
            ) : null}

            {data.totals.attempts === 0 ? (
              <div className={`${panel} px-4 py-5`}>
                <h2 className="text-[14px] font-bold text-[#111827]">
                  {dict.dashboard.emptyTitle}
                </h2>
                <p className="mt-1 text-[12.5px] leading-5 text-[#4b5563]">
                  {dict.dashboard.emptyBody}
                </p>
                <Link
                  href={`/${locale}/practice?exam=${examSlug}&mode=diagnostic`}
                  className={`${primaryAction} mt-3`}
                >
                  {dict.dashboard.takeDiagnostic}
                </Link>
              </div>
            ) : null}

            <section aria-labelledby="weak-heading" className={panel}>
              <div className="flex items-center justify-between gap-3 border-b border-[#e7e7e1] bg-[#fafaf7] px-4 py-2.5">
                <h2
                  id="weak-heading"
                  className="text-[10px] font-semibold uppercase tracking-[0.15em] text-[#6b7280]"
                >
                  {dict.dashboard.weakTitle}
                </h2>
                <Link href={`/${locale}/progress`} className={ghostLink}>
                  {dict.dashboard.viewProgress} →
                </Link>
              </div>
              {data.weakTopics.length === 0 ? (
                <p className="px-4 py-4 text-[12.5px] text-[#6b7280]">
                  {dict.landing.readinessBody}
                </p>
              ) : (
                <div className="grid divide-y divide-[#eeeeea] sm:grid-cols-2 sm:divide-x sm:divide-y-0">
                  {data.weakTopics.map((topic) => (
                    <div key={topic.topicId} className="px-4 py-3.5">
                      <p className="text-[13px] font-semibold text-[#111827]">{topic.topicName}</p>
                      <p className="mt-0.5 text-[11px] text-[#6b7280]">
                        {topic.accuracy}% · {topic.attempts} {dict.common.questions}
                      </p>
                      <div className="mt-2 h-1.5 w-full bg-[#ecece6]" aria-hidden="true">
                        <div
                          className="h-full bg-[var(--exam-accent)]"
                          style={{ width: `${Math.max(0, Math.min(100, topic.accuracy))}%` }}
                        />
                      </div>
                      <Link
                        href={`/${locale}/practice?mode=topic&exam=${topic.examSlug}&topic=${topic.topicId}`}
                        className={`${ghostLink} mt-2.5 inline-flex`}
                      >
                        {dict.dashboard.practiceTopic} →
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section aria-labelledby="performance-heading" className={panel}>
              <h2 id="performance-heading" className={panelHeading}>
                {dict.dashboard.performanceTitle}
              </h2>
              <div className="px-4 py-4">
                {data.recentAttempts.length === 0 ? (
                  <p className="text-[12.5px] text-[#6b7280]">{dict.dashboard.noRecent}</p>
                ) : (
                  <>
                    <div className="flex h-28 items-end gap-2 border-b border-[#e7e7e1] pb-1">
                      {[...data.recentAttempts]
                        .reverse()
                        .slice(-8)
                        .map((attempt) => (
                          <div
                            key={attempt.id}
                            className="flex flex-1 flex-col items-center justify-end gap-1.5"
                          >
                            <span className="text-[10px] tabular-nums text-[#6b7280]">
                              {attempt.percentage === null ? "—" : `${attempt.percentage}%`}
                            </span>
                            <div
                              aria-hidden="true"
                              className="w-full bg-[var(--exam-accent)]/75"
                              style={{ height: `${Math.max(6, (attempt.percentage ?? 0) * 0.85)}px` }}
                            />
                          </div>
                        ))}
                    </div>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-[11px] text-[#6b7280]">
                      <span>{dict.dashboard.trendNote}</span>
                      <span>
                        {dict.dashboard.bestScore}:{" "}
                        {Math.max(
                          ...data.recentAttempts.map((attempt) => attempt.percentage ?? 0),
                        )}
                        %
                      </span>
                    </div>
                  </>
                )}
              </div>
            </section>

            <section aria-labelledby="recent-heading" className={panel}>
              <h2 id="recent-heading" className={panelHeading}>
                {dict.dashboard.recentTitle}
              </h2>
              {data.recentAttempts.length === 0 ? (
                <p className="px-4 py-4 text-[12.5px] text-[#6b7280]">
                  {dict.dashboard.noRecent}
                </p>
              ) : (
                <div className="divide-y divide-[#eeeeea]">
                  {data.recentAttempts.map((attempt) => (
                    <div
                      key={attempt.id}
                      className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                    >
                      <div>
                        <p className="text-[12.5px] font-semibold text-[#111827]">
                          {attempt.template?.name ?? attempt.mode.toLowerCase().replace("_", " ")}
                        </p>
                        <p className="text-[11px] text-[#6b7280]">
                          {attempt.questions} {dict.common.questions}
                        </p>
                      </div>
                      <div className="flex items-center gap-4">
                        <p className="text-[18px] font-bold tabular-nums text-[#111827]">
                          {attempt.percentage === null ? "—" : `${attempt.percentage}%`}
                        </p>
                        <Link href={`/${locale}/results/${attempt.id}`} className={ghostLink}>
                          {dict.results.title} →
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          <aside className="space-y-4">
            <GoalCard
              locale={locale}
              title={dict.dashboard.weekGoal}
              hint={dict.dashboard.goalHint}
              minutesLabel={dict.common.minutes}
              editLabel={dict.dashboard.goalEdit}
              saveLabel={dict.dashboard.goalSave}
              cancelLabel={dict.dashboard.goalCancel}
              savedLabel={dict.dashboard.goalSaved}
              rangeLabel={dict.dashboard.goalRange}
              completedMinutes={data.weeklyGoal.completedMinutes}
              targetMinutes={data.weeklyGoal.targetMinutes}
            />

            <div className={panel}>
              <p className={panelHeading}>{dict.dashboard.streak}</p>
              <p className="px-4 py-3.5 text-[12.5px] font-medium text-[#111827]">
                {data.streak.days > 0
                  ? t(dict.dashboard.streakDays, { count: data.streak.days })
                  : dict.dashboard.noStreak}
              </p>
            </div>

            <div className={panel}>
              <div className="flex items-center justify-between gap-3 px-4 py-3">
                <h2 className="text-[13px] font-semibold text-[#111827]">
                  {dict.dashboard.readiness}
                </h2>
                <span
                  className={
                    data.readiness.confidence === "high"
                      ? "border border-[#2f6b47]/30 bg-[#eef6ef] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#2f6b47]"
                      : "border border-[#d6d6cf] bg-white px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#6b7280]"
                  }
                >
                  {data.readiness.confidence}
                </span>
              </div>
              <div className="border-t border-[#eeeeea] px-4 py-3.5">
                <div className="flex items-end justify-between">
                  <p className="text-[40px] font-bold leading-none tabular-nums text-[#111827]">
                    <AnimatedNumber value={Math.round(data.readiness.score)} locale={locale} />
                  </p>
                  <p className="pb-1 text-[11px] text-[#6b7280]">
                    {dict.dashboard.readinessScale}
                  </p>
                </div>
                <div className="mt-3 h-1.5 w-full bg-[#ecece6]" aria-hidden="true">
                  <div
                    className="h-full bg-[var(--exam-accent)]"
                    style={{ width: `${Math.max(0, Math.min(100, data.readiness.score))}%` }}
                  />
                </div>
                <ul className="mt-3 space-y-1 text-[11px] leading-5 text-[#6b7280]">
                  {data.readiness.caveats.slice(0, 2).map((caveat) => (
                    <li key={caveat}>· {caveat}</li>
                  ))}
                </ul>
                <Link
                  href={`/${locale}/progress`}
                  className={`${ghostLink} mt-2.5 inline-flex`}
                >
                  {dict.dashboard.readinessMethod} →
                </Link>
              </div>
            </div>

            <VocabCard
              locale={locale}
              examSlug={examSlug}
              title={dict.dashboard.vocabTitle}
              body={dict.dashboard.vocabBody}
              cta={dict.dashboard.vocabCta}
              masteredLabel={dict.vocab.mastered}
            />

            {notesFirst && examSlug ? (
              <div className={panel}>
                <h2 className="px-4 pt-3.5 text-[13px] font-semibold text-[#111827]">
                  {dict.exams.studyNotes}
                </h2>
                <div className="px-4 pb-3.5 pt-1">
                  <p className="text-[11.5px] leading-5 text-[#6b7280]">{dict.exams.notesBody}</p>
                  <Link
                    href={`/${locale}/exams/${examSlug}#notes`}
                    className={`${ghostLink} mt-2.5 inline-flex`}
                  >
                    {dict.exams.downloadPdf} →
                  </Link>
                </div>
              </div>
            ) : null}

            <div className={panel}>
              <h2 className="px-4 pt-3.5 text-[13px] font-semibold text-[#111827]">
                {dict.dashboard.topicPractice}
              </h2>
              <div className="px-4 pb-3.5 pt-1">
                <p className="text-[11.5px] leading-5 text-[#6b7280]">
                  {dict.dashboard.topicPracticeBody}
                </p>
                <Link
                  href={examSlug ? `/${locale}/exams/${examSlug}` : `/${locale}/exams`}
                  className={`${ghostLink} mt-2.5 inline-flex`}
                >
                  {dict.dashboard.browseTopics} →
                </Link>
              </div>
            </div>

            <div className={panel}>
              <dl className="grid grid-cols-2 divide-x divide-y divide-[#eeeeea]">
                {[
                  {
                    label: dict.dashboard.accuracy,
                    value: `${formatNumber(data.totals.accuracy, locale)}%`,
                  },
                  {
                    label: dict.dashboard.questionsAttempted,
                    value: formatNumber(data.totals.questionsAttempted, locale),
                  },
                  {
                    label: dict.dashboard.studyTime,
                    value: `${formatNumber(data.totals.studyMinutes, locale)} ${dict.common.minutes}`,
                  },
                  {
                    label: dict.dashboard.totalAttempts,
                    value: formatNumber(data.totals.attempts, locale),
                  },
                ].map((stat) => (
                  <div key={stat.label} className="px-4 py-3">
                    <dt className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-[#6b7280]">
                      {stat.label}
                    </dt>
                    <dd className="mt-1 text-[18px] font-bold tabular-nums text-[#111827]">
                      {stat.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
