import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Alert, Badge, Button, Card, EmptyState, Progress, Stat } from "@prashnex/ui";
import { formatNumber, getDictionary, isLocale, t } from "@/i18n";
import { apiGet, getSessionUser } from "@/lib/api";
import type { DashboardDto, RecommendationDto } from "@/lib/types";
import { AnimatedNumber } from "@/components/motion/animated-number";
import { GoalCard } from "@/components/dashboard/goal-card";
import { VocabCard } from "@/components/dashboard/vocab-card";
import { DailyChallengeCard } from "@/components/dashboard/daily-challenge-card";

export const dynamic = "force-dynamic";

function recommendationHref(
  recommendation: RecommendationDto,
  locale: string,
  fallbackExam: string,
): string {
  switch (recommendation.code) {
    case "diagnostic":
      return `/${locale}/practice?exam=${recommendation.examSlug ?? fallbackExam}&mode=diagnostic`;
    case "review_mistakes":
    case "spaced_review":
      return `/${locale}/practice?mode=mistakes${fallbackExam ? `&exam=${fallbackExam}` : ""}`;
    case "weak_topic":
      return `/${locale}/practice?mode=topic&exam=${recommendation.examSlug ?? fallbackExam}&topic=${recommendation.topicId ?? ""}`;
    case "exam_countdown":
      return `/${locale}/practice?exam=${fallbackExam}&mode=mock`;
    default:
      return `/${locale}/practice?exam=${fallbackExam}`;
  }
}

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
        <Alert tone="danger" title={dict.common.error}>
          <Link href={`/${locale}/dashboard`} className="underline">
            {dict.common.retry}
          </Link>
        </Alert>
      </div>
    );
  }

  const primaryExam = data.exams[0];
  const examSlug = primaryExam?.slug ?? "";
  const target = primaryExam?.daysUntilTarget;

  return (
    <div className="page-container py-12 sm:py-16">
      <header className="flex flex-wrap items-start justify-between gap-5" data-hero>
        <div>
          <p className="eyebrow">{dict.dashboard.subheading}</p>
          <h1 className="mt-4 text-4xl leading-[1.04] tracking-[-0.035em] text-ink sm:text-5xl">
            {t(dict.dashboard.greeting, { name: data.learner.displayName })}
          </h1>
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
            {data.exams.map((exam) => (
              <Badge key={exam.slug} tone={exam.isPrimary ? "brand" : "neutral"}>
                {locale === "ne" && exam.nameNe ? exam.nameNe : exam.name}
              </Badge>
            ))}
            {primaryExam?.targetExamDate ? (
              <span className="text-ink-muted">
                {dict.dashboard.targetDate}:{" "}
                {target !== null
                  ? t(dict.dashboard.daysLeft, { days: target })
                  : primaryExam.targetExamDate}
              </span>
            ) : (
              <span className="text-ink-muted">{dict.dashboard.noTarget}</span>
            )}
          </div>
        </div>
        <Link href={`/${locale}/practice?exam=${examSlug}`}>
          <Button>{dict.common.startPractice}</Button>
        </Link>
      </header>

      {data.streak.days === 0 ? (
        <div className="mt-6" data-reveal>
          <Alert tone="info" title={dict.dashboard.streakNudge}>
            <span className="flex flex-wrap items-center gap-3">
              {dict.dashboard.streakNudgeBody}
              <Link
                href={`/${locale}/practice?exam=${examSlug}&mode=quick`}
                className="font-semibold underline"
              >
                {dict.common.startPractice}
              </Link>
            </span>
          </Alert>
        </div>
      ) : null}

      <section aria-label={dict.dashboard.quickTitle} className="mt-6" data-reveal>
        <h2 className="text-[10px] font-semibold uppercase tracking-[0.18em] text-ink-muted">
          {dict.dashboard.quickTitle}
        </h2>
        <div className="mt-2 flex flex-wrap gap-2">
          {[
            { label: dict.dashboard.quickDiagnostic, mode: "diagnostic" },
            { label: dict.dashboard.quickSet, mode: "quick" },
            { label: dict.dashboard.quickMistakes, mode: "mistakes" },
            { label: dict.dashboard.quickMock, mode: "mock" },
          ].map((action) => (
            <Link
              key={action.mode}
              href={`/${locale}/practice?exam=${examSlug}&mode=${action.mode}`}
              className="rounded-full border border-line/70 bg-white/40 px-4 py-2 text-xs font-semibold text-ink backdrop-blur-sm transition-colors hover:bg-white/70 dark:border-white/10 dark:bg-white/5 dark:hover:bg-white/10"
            >
              {action.label}
            </Link>
          ))}
        </div>
      </section>

      {data.dailyChallenge.enabled ? (
        <div className="mt-6" data-reveal>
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
        <Card
          className="mt-8 overflow-hidden border-accent-300/50 p-6 before:absolute before:inset-y-6 before:left-0 before:w-px before:bg-accent-500/60 before:content-['']"
          data-reveal
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-accent-700">
                {dict.dashboard.continueTitle}
              </p>
              <p className="mt-1 text-sm text-ink-muted">
                {t(dict.dashboard.continueBody, {
                  count: data.continueAttempt.totalQuestions,
                  mode: data.continueAttempt.mode.toLowerCase().replace("_", " "),
                })}
              </p>
            </div>
            <Link href={`/${locale}/practice/session/${data.continueAttempt.id}`}>
              <Button>{dict.dashboard.resume}</Button>
            </Link>
          </div>
        </Card>
      ) : null}

      <div className="mt-8 grid gap-5 lg:grid-cols-[1.35fr_0.65fr]" data-reveal>
        <div className="space-y-5">
          {data.recommendations.length > 0 ? (
            <section aria-labelledby="recommended-heading">
              <h2
                id="recommended-heading"
                className="text-[10px] font-semibold uppercase tracking-[0.18em] text-ink-muted"
              >
                {dict.dashboard.recommended}
              </h2>
              <div className="mt-3 space-y-3">
                {data.recommendations.slice(0, 2).map((recommendation) => (
                  <Card
                    key={`${recommendation.code}-${recommendation.topicId ?? ""}`}
                    className="p-6"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="max-w-lg">
                        <h3 className="text-base font-semibold text-ink">{recommendation.title}</h3>
                        <p className="mt-1 text-sm leading-6 text-ink-muted">
                          {recommendation.description}
                        </p>
                      </div>
                      <Link href={recommendationHref(recommendation, locale, examSlug)}>
                        <Button size="sm" variant="secondary">
                          {dict.common.startPractice}
                        </Button>
                      </Link>
                    </div>
                  </Card>
                ))}
              </div>
            </section>
          ) : null}

          {data.totals.attempts === 0 ? (
            <EmptyState
              title={dict.dashboard.emptyTitle}
              description={dict.dashboard.emptyBody}
              action={
                <Link href={`/${locale}/practice?exam=${examSlug}&mode=diagnostic`}>
                  <Button>{dict.dashboard.takeDiagnostic}</Button>
                </Link>
              }
            />
          ) : null}

          <section aria-labelledby="weak-heading">
            <div className="flex items-center justify-between gap-3">
              <h2
                id="weak-heading"
                className="text-[10px] font-semibold uppercase tracking-[0.18em] text-ink-muted"
              >
                {dict.dashboard.weakTitle}
              </h2>
              <Link href={`/${locale}/progress`} className="text-xs font-semibold text-brand-700">
                {dict.dashboard.viewProgress} →
              </Link>
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {data.weakTopics.length === 0 ? (
                <Card className="p-4 text-sm text-ink-muted sm:col-span-2">
                  {dict.landing.readinessBody}
                </Card>
              ) : (
                data.weakTopics.map((topic) => (
                  <Card key={topic.topicId} className="p-5">
                    <p className="text-sm font-semibold text-ink">{topic.topicName}</p>
                    <p className="mt-1 text-xs text-ink-muted">
                      {topic.accuracy}% · {topic.attempts} {dict.common.questions}
                    </p>
                    <Progress
                      value={topic.accuracy}
                      label={`${topic.topicName} accuracy`}
                      className="mt-3"
                      tone="accent"
                    />
                    <Link
                      href={`/${locale}/practice?mode=topic&exam=${topic.examSlug}&topic=${topic.topicId}`}
                      className="mt-3 inline-flex text-xs font-semibold text-brand-700 hover:text-brand-900"
                    >
                      {dict.dashboard.practiceTopic} →
                    </Link>
                  </Card>
                ))
              )}
            </div>
          </section>

          <section aria-labelledby="performance-heading">
            <h2
              id="performance-heading"
              className="text-[10px] font-semibold uppercase tracking-[0.18em] text-ink-muted"
            >
              {dict.dashboard.performanceTitle}
            </h2>
            <Card className="mt-3 p-5">
              {data.recentAttempts.length === 0 ? (
                <p className="text-sm text-ink-muted">{dict.dashboard.noRecent}</p>
              ) : (
                <>
                  <div className="flex h-28 items-end gap-2">
                    {[...data.recentAttempts]
                      .reverse()
                      .slice(-8)
                      .map((attempt) => (
                        <div key={attempt.id} className="flex flex-1 flex-col items-center gap-1.5">
                          <span className="text-[10px] tabular-nums text-ink-muted">
                            {attempt.percentage === null ? "—" : `${attempt.percentage}%`}
                          </span>
                          <div
                            aria-hidden="true"
                            className="w-full rounded-t-md bg-brand-600/70"
                            style={{ height: `${Math.max(6, (attempt.percentage ?? 0) * 0.85)}px` }}
                          />
                        </div>
                      ))}
                  </div>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-line/50 pt-3 text-xs text-ink-muted">
                    <span>{dict.dashboard.trendNote}</span>
                    <span>
                      {dict.dashboard.bestScore}:{" "}
                      {Math.max(...data.recentAttempts.map((attempt) => attempt.percentage ?? 0))}%
                    </span>
                  </div>
                </>
              )}
            </Card>
          </section>

          <section aria-labelledby="recent-heading">
            <h2
              id="recent-heading"
              className="text-[10px] font-semibold uppercase tracking-[0.18em] text-ink-muted"
            >
              {dict.dashboard.recentTitle}
            </h2>
            <Card className="mt-3 divide-y divide-line/55">
              {data.recentAttempts.length === 0 ? (
                <p className="p-5 text-sm text-ink-muted">{dict.dashboard.noRecent}</p>
              ) : (
                data.recentAttempts.map((attempt) => (
                  <div
                    key={attempt.id}
                    className="flex flex-wrap items-center justify-between gap-3 p-4"
                  >
                    <div>
                      <p className="text-sm font-medium text-ink">
                        {attempt.template?.name ?? attempt.mode.toLowerCase().replace("_", " ")}
                      </p>
                      <p className="text-xs text-ink-muted">
                        {attempt.questions} {dict.common.questions}
                      </p>
                    </div>
                    <div className="flex items-center gap-4">
                      <p className="font-display text-xl tabular-nums text-ink">
                        {attempt.percentage === null ? "—" : `${attempt.percentage}%`}
                      </p>
                      <Link
                        href={`/${locale}/results/${attempt.id}`}
                        className="text-xs font-semibold text-brand-700 hover:text-brand-900"
                      >
                        {dict.results.title} →
                      </Link>
                    </div>
                  </div>
                ))
              )}
            </Card>
          </section>
        </div>

        <aside className="space-y-5">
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

          <Card className="p-6">
            <p className="text-xs uppercase tracking-wide text-ink-muted">
              {dict.dashboard.streak}
            </p>
            <p className="mt-1 text-sm font-medium text-ink">
              {data.streak.days > 0
                ? t(dict.dashboard.streakDays, { count: data.streak.days })
                : dict.dashboard.noStreak}
            </p>
          </Card>

          <Card className="p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-sm font-semibold text-ink">{dict.dashboard.readiness}</h2>
              <Badge tone={data.readiness.confidence === "high" ? "success" : "neutral"}>
                {data.readiness.confidence}
              </Badge>
            </div>
            <div className="mt-3 flex items-end justify-between">
              <p className="font-display text-5xl tabular-nums tracking-[-0.04em] text-ink">
                <AnimatedNumber value={Math.round(data.readiness.score)} locale={locale} />
              </p>
              <p className="pb-1.5 text-xs text-ink-muted">{dict.dashboard.readinessScale}</p>
            </div>
            <Progress
              value={data.readiness.score}
              label={dict.dashboard.readiness}
              className="mt-3"
              tone="accent"
            />
            <ul className="mt-3 space-y-1.5 text-xs leading-5 text-ink-muted">
              {data.readiness.caveats.slice(0, 2).map((caveat) => (
                <li key={caveat}>· {caveat}</li>
              ))}
            </ul>
            <Link
              href={`/${locale}/progress`}
              className="mt-3 inline-flex text-xs font-semibold text-brand-700 hover:text-brand-900"
            >
              {dict.dashboard.readinessMethod} →
            </Link>
          </Card>

          <VocabCard
            locale={locale}
            examSlug={examSlug}
            title={dict.dashboard.vocabTitle}
            body={dict.dashboard.vocabBody}
            cta={dict.dashboard.vocabCta}
            masteredLabel={dict.vocab.mastered}
          />

          <Card className="p-6">
            <h2 className="text-sm font-semibold text-ink">{dict.dashboard.topicPractice}</h2>
            <p className="mt-1 text-xs leading-5 text-ink-muted">
              {dict.dashboard.topicPracticeBody}
            </p>
            <Link
              href={examSlug ? `/${locale}/exams/${examSlug}` : `/${locale}/exams`}
              className="mt-3 inline-flex text-xs font-semibold text-brand-700 hover:text-brand-900"
            >
              {dict.dashboard.browseTopics} →
            </Link>
          </Card>

          <Card className="p-6">
            <dl className="grid grid-cols-2 gap-6">
              <Stat
                label={dict.dashboard.accuracy}
                value={`${formatNumber(data.totals.accuracy, locale)}%`}
              />
              <Stat
                label={dict.dashboard.questionsAttempted}
                value={formatNumber(data.totals.questionsAttempted, locale)}
              />
              <Stat
                label={dict.dashboard.studyTime}
                value={`${formatNumber(data.totals.studyMinutes, locale)} ${dict.common.minutes}`}
              />
              <Stat
                label={dict.dashboard.totalAttempts}
                value={formatNumber(data.totals.attempts, locale)}
              />
            </dl>
          </Card>
        </aside>
      </div>
    </div>
  );
}
