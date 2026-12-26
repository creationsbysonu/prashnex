import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Badge, Card, EmptyState, Progress, Stat } from "@prashnex/ui";
import { formatNumber, getDictionary, isLocale } from "@/i18n";
import { apiGet } from "@/lib/api";
import type { DashboardDto, MeDto } from "@/lib/types";
import { AnimatedNumber } from "@/components/motion/animated-number";
import { privatePageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return privatePageMetadata(locale, "Progress | Prashnex");
}

export default async function ProgressPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);

  const me = await apiGet<MeDto>("/users/me");
  if (!me) {
    redirect(`/${locale}/sign-in?returnTo=${encodeURIComponent(`/${locale}/progress`)}`);
  }
  if (!me.onboardingCompleted) redirect(`/${locale}/onboarding`);

  const data = await apiGet<DashboardDto>("/learning/dashboard");
  if (!data) {
    return (
      <div className="page-container py-12">
        <p className="text-sm text-ink-muted">{dict.common.error}</p>
      </div>
    );
  }

  return (
    <div className="page-container py-12 sm:py-16">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">{dict.dashboard.readiness}</p>
          <h1 className="mt-4 text-4xl leading-[1.04] tracking-[-0.04em] text-ink sm:text-5xl">{dict.dashboard.viewProgress}</h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-ink-muted">{dict.dashboard.readinessCaveat}</p>
        </div>
        <Link href={`/${locale}/dashboard`} className="text-sm font-semibold text-brand-700">
          {dict.common.backToDashboard} →
        </Link>
      </div>

      <div className="mt-7 grid gap-5 lg:grid-cols-[0.9fr_1.1fr]" data-reveal>
        <Card className="p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold uppercase tracking-wide text-ink-muted">
                {dict.dashboard.readiness}
              </h2>
              <p className="mt-3 font-display text-6xl leading-none tabular-nums tracking-[-0.05em] text-ink">
                <AnimatedNumber value={Math.round(data.readiness.score)} locale={locale} />
                <span className="ml-1 text-sm font-medium text-ink-muted">
                  / 100
                </span>
              </p>
            </div>
            <Badge tone={data.readiness.confidence === "high" ? "success" : "warning"}>
              {data.readiness.confidence}
            </Badge>
          </div>
          <Progress
            value={data.readiness.score}
            label={dict.dashboard.readiness}
            className="mt-4 h-2.5"
            tone="accent"
          />

          <dl className="mt-6 grid grid-cols-2 gap-4">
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
            <Stat label={dict.dashboard.streak} value={formatNumber(data.streak.days, locale)} />
          </dl>

          <div className="mt-6 rounded-2xl border border-line/50 bg-white/25 p-4 dark:bg-white/5">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
              {dict.dashboard.readinessMethod}
            </h3>
            <p className="mt-2 text-xs leading-6 text-ink-muted">{data.readiness.methodology}</p>
            <ul className="mt-2 space-y-1 text-xs leading-5 text-ink-muted">
              {data.readiness.caveats.map((caveat) => (
                <li key={caveat}>· {caveat}</li>
              ))}
            </ul>
          </div>
        </Card>

        <Card className="p-6">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-ink-muted">
            {dict.dashboard.weakTitle}
          </h2>
          {data.mastery.length === 0 ? (
            <div className="mt-4">
              <EmptyState title={dict.dashboard.emptyTitle} description={dict.dashboard.emptyBody} />
            </div>
          ) : (
            <ul className="mt-4 space-y-4">
              {[...data.mastery]
                .sort((a, b) => a.mastery - b.mastery)
                .map((topic) => (
                  <li key={topic.topicId}>
                    <div className="flex items-center justify-between gap-3 text-sm">
                      <span className="font-medium text-ink">{topic.topicName}</span>
                      <span className="tabular-nums text-ink-muted">
                        {formatNumber(Math.round(topic.mastery), locale)}%
                      </span>
                    </div>
                    <Progress
                      value={topic.mastery}
                      label={`${topic.topicName} mastery`}
                      className="mt-1.5 h-1.5"
                      tone={topic.mastery >= 65 ? "success" : "brand"}
                    />
                    <p className="mt-1 text-xs text-ink-muted">
                      {topic.sampleSize} {dict.common.questions} · {topic.label.replace("_", " ")} ·{" "}
                      {dict.dashboard.readiness} confidence{" "}
                      {Math.round(topic.confidence * 100)}%
                    </p>
                  </li>
                ))}
            </ul>
          )}
        </Card>
      </div>

      <div className="mt-5 grid gap-5 md:grid-cols-2" data-reveal>
        <Card className="p-6">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-ink-muted">
            {dict.dashboard.strongTitle}
          </h2>
          <ul className="mt-3 space-y-2">
            {data.strongTopics.length === 0 ? (
              <li className="text-sm text-ink-muted">{dict.dashboard.emptyBody}</li>
            ) : (
              data.strongTopics.map((topic) => (
                <li key={topic.topicId} className="flex items-center justify-between gap-3 text-sm">
                  <span className="text-ink">{topic.topicName}</span>
                  <Badge tone="success">{topic.accuracy}%</Badge>
                </li>
              ))
            )}
          </ul>
        </Card>

        <Card className="p-6">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-ink-muted">
            {dict.dashboard.recentTitle}
          </h2>
          <ul className="mt-3 divide-y divide-line">
            {data.recentAttempts.length === 0 ? (
              <li className="py-2 text-sm text-ink-muted">{dict.dashboard.noRecent}</li>
            ) : (
              data.recentAttempts.map((attempt) => (
                <li key={attempt.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <span className="text-ink">
                    {attempt.template?.name ?? attempt.mode.replace("_", " ")}
                  </span>
                  <Link
                    href={`/${locale}/results/${attempt.id}`}
                    className="font-semibold tabular-nums text-brand-700 hover:text-brand-900"
                  >
                    {attempt.percentage === null ? "—" : `${attempt.percentage}%`}
                  </Link>
                </li>
              ))
            )}
          </ul>
        </Card>
      </div>
    </div>
  );
}
