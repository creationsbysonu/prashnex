"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { Alert, Badge, Button, Card, Progress } from "@prashnex/ui";
import { AnimatedNumber } from "@/components/motion/animated-number";
import { SavedQuestionActions } from "@/components/saved-question-actions";
import { LottiePlayer } from "@/components/motion/lottie-player";
import successBloom from "@/components/motion/animations/success-bloom.json";
import studyLoader from "@/components/motion/animations/study-loader.json";
import { cn } from "@prashnex/ui";
import { ApiError, apiFetch } from "@/lib/client";
import { formatNumber, type Dictionary, type Locale } from "@/i18n";
import type { ResultDto } from "@/lib/types";

type Filter = "all" | "incorrect" | "skipped";

function formatTime(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  return `${minutes}m ${remainder}s`;
}

export function ResultView({
  attemptId,
  locale,
  dict,
}: {
  attemptId: string;
  locale: Locale;
  dict: Dictionary;
}) {
  const [result, setResult] = useState<ResultDto | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const data = await apiFetch<ResultDto>(`/attempts/${attemptId}/result`);
        if (active) setResult(data);
      } catch (caught) {
        if (!active) return;
        setError(
          caught instanceof ApiError && caught.status === 401
            ? dict.errors.unauthorized
            : dict.results.noResult,
        );
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [attemptId]);

  const review = useMemo(() => {
    if (!result) return [];
    if (filter === "incorrect") {
      return result.review.filter(
        (item) => item.kind === "MCQ" && item.selectedOptionId !== null && !item.isCorrect,
      );
    }
    if (filter === "skipped") {
      return result.review.filter((item) => item.kind === "MCQ" && item.selectedOptionId === null);
    }
    return result.review;
  }, [filter, result]);

  useGSAP(
    () => {
      if (!result || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      gsap.from("[data-result-hero]", {
        y: 18,
        autoAlpha: 0,
        duration: 0.75,
        stagger: 0.07,
        ease: "power3.out",
        clearProps: "opacity,visibility,transform",
      });
      gsap.from("[data-result-card]", {
        y: 24,
        autoAlpha: 0,
        duration: 0.82,
        stagger: 0.1,
        delay: 0.12,
        ease: "power3.out",
        clearProps: "opacity,visibility,transform",
      });
    },
    { dependencies: [result], scope: rootRef },
  );

  if (error) {
    return (
      <div className="page-container py-16">
        <Alert tone="danger" title={error}>
          <Link href={`/${locale}/dashboard`} className="underline">
            {dict.common.backToDashboard}
          </Link>
        </Alert>
      </div>
    );
  }

  if (!result) {
    return (
      <div className="page-container flex flex-col items-center gap-4 py-20 text-center">
        <LottiePlayer animationData={studyLoader} className="size-24 dark:brightness-150" loop />
        <p className="text-sm text-ink-muted" role="status">
          {dict.common.loading}
        </p>
      </div>
    );
  }

  const { score } = result;
  const incorrectCount = result.review.filter(
    (item) => item.kind === "MCQ" && item.selectedOptionId !== null && !item.isCorrect,
  ).length;

  return (
    <div ref={rootRef} className="page-container py-10 sm:py-14">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div className="relative">
          <p className="eyebrow" data-result-hero>
            {dict.results.title}
          </p>
          <h1
            className="mt-4 text-6xl leading-none tracking-[-0.055em] text-ink sm:text-7xl"
            data-result-hero
          >
            <AnimatedNumber
              value={Math.round(score.percentage)}
              locale={locale}
              suffix="%"
            />
          </h1>
          {score.percentage >= 60 ? (
            <div className="pointer-events-none absolute -right-24 top-1/2 hidden size-28 -translate-y-1/2 opacity-90 dark:brightness-150 lg:block">
              <LottiePlayer animationData={successBloom} loop={false} playOnView />
            </div>
          ) : null}
          <p className="mt-2 text-sm text-ink-muted" data-result-hero>
            {formatNumber(score.score, locale)} / {formatNumber(score.maxScore, locale)}{" "}
            {dict.results.score.toLowerCase()}
          </p>
        </div>
        <div className="flex flex-wrap gap-2" data-result-hero>
          <Link href={`/${locale}/practice?mode=mistakes`}>
            <Button variant="secondary">{dict.results.practiceMistakes}</Button>
          </Link>
          <Link href={`/${locale}/dashboard`}>
            <Button>{dict.results.backDashboard}</Button>
          </Link>
        </div>
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
        <Card className="p-6 sm:p-7" data-result-card>
          <div className="grid grid-cols-2 gap-5 sm:grid-cols-4">
            {[
              { label: dict.results.correct, value: score.correct, tone: "text-success-700" },
              { label: dict.results.incorrect, value: score.incorrect, tone: "text-danger-700" },
              { label: dict.results.skipped, value: score.skipped, tone: "text-ink-muted" },
              { label: dict.results.marked, value: score.markedForReview, tone: "text-warning-700" },
            ].map((item) => (
              <div key={item.label}>
                <p className="text-xs uppercase tracking-wide text-ink-muted">{item.label}</p>
                <p className={cn("mt-1 font-display text-3xl tabular-nums", item.tone)}>
                  {formatNumber(item.value, locale)}
                </p>
              </div>
            ))}
          </div>
          <div className="mt-6 grid gap-4 border-t border-line pt-5 sm:grid-cols-3">
            <div>
              <p className="text-xs uppercase tracking-wide text-ink-muted">
                {dict.results.accuracy}
              </p>
              <p className="mt-1 text-lg font-semibold tabular-nums text-ink">
                {formatNumber(score.accuracy, locale)}%
              </p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wide text-ink-muted">{dict.results.time}</p>
              <p className="mt-1 text-lg font-semibold tabular-nums text-ink">
                {formatTime(score.timeSpentSeconds)}
              </p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wide text-ink-muted">
                {dict.results.percentile}
              </p>
              <p className="mt-1 text-lg font-semibold tabular-nums text-ink">
                {score.percentile === null ? "—" : `${score.percentile}`}
              </p>
              <p className="mt-0.5 text-[11px] leading-4 text-ink-muted">
                {score.percentile === null ? dict.results.percentileNote : "p"}
              </p>
            </div>
          </div>
        </Card>

        <Card className="p-6 sm:p-7" data-result-card>
          <h2 className="text-sm font-semibold text-ink">{dict.results.topicsTitle}</h2>
          {score.topics.length === 0 ? (
            <p className="mt-2 text-sm text-ink-muted">{dict.results.noResult}</p>
          ) : (
            <ul className="mt-3 space-y-3">
              {score.topics.map((topic) => (
                <li key={topic.topicId}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-ink">{topic.topicName ?? "Topic"}</span>
                    <span className="tabular-nums text-ink-muted">
                      {topic.correct}/{topic.total}
                    </span>
                  </div>
                  <Progress
                    value={topic.accuracy}
                    label={`${topic.topicName ?? "Topic"} accuracy`}
                    className="mt-1.5 h-1.5"
                    tone={topic.accuracy >= 65 ? "success" : "brand"}
                  />
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <section className="mt-10">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold tracking-tight text-ink">
              {dict.results.reviewTitle}
            </h2>
            <p className="mt-1 text-sm text-ink-muted">{dict.results.reviewHint}</p>
          </div>
          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label={dict.results.reviewTitle}>
            {(
              [
                { id: "all", label: dict.results.all, count: result.review.length },
                { id: "incorrect", label: dict.results.incorrectOnly, count: incorrectCount },
                {
                  id: "skipped",
                  label: dict.results.skippedOnly,
                  count: result.review.filter(
                    (item) => item.kind === "MCQ" && item.selectedOptionId === null,
                  ).length,
                },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={filter === tab.id}
                onClick={() => setFilter(tab.id)}
                className={cn(
                  "rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors",
                  filter === tab.id
                    ? "border-brand-700 bg-brand-700 text-white"
                    : "border-line/70 text-ink-muted hover:bg-white/40 dark:hover:bg-white/5",
                )}
              >
                {tab.label} ({tab.count})
              </button>
            ))}
          </div>
        </div>

        {result.explanationWithheld ? (
          <div className="mt-5">
            <Alert tone="warning" title={dict.results.withheld} />
          </div>
        ) : null}

        {!result.reviewAvailable ? (
          <div className="mt-5">
            <Alert tone="warning" title={dict.results.withheld} />
          </div>
        ) : null}

        <div className="mt-5 space-y-4">
          {review.map((item) => (
            <Card key={item.attemptQuestionId} className="overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line/55 bg-white/20 px-5 py-3 dark:bg-white/5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-ink-muted">#{item.position + 1}</span>
                  <Badge tone="neutral">{item.topic.name}</Badge>
                  <Badge tone="neutral">{item.difficulty.toLowerCase()}</Badge>
                  {item.language === "ne" ? <Badge tone="accent">नेपाली</Badge> : null}
                </div>
                <Badge
                  tone={
                    item.kind !== "MCQ"
                      ? "accent"
                      : item.selectedOptionId === null
                        ? "neutral"
                        : item.isCorrect
                          ? "success"
                          : "danger"
                  }
                >
                  {item.kind !== "MCQ"
                    ? dict.results.notScored
                    : item.selectedOptionId === null
                      ? dict.results.skipped
                      : item.isCorrect
                        ? dict.results.correct
                        : dict.results.incorrect}
                </Badge>
              </div>

              <div className="px-5 py-4">
                <h3 className="text-sm font-medium leading-6 text-ink" lang={item.language}>
                  {item.stem}
                </h3>

                {item.assets.length > 0 ? (
                  <div className="mt-3 space-y-2.5">
                    {item.assets.map((asset) =>
                      asset.url ? (
                        <figure key={asset.id}>
                          <img
                            src={asset.url}
                            alt={asset.altText}
                            width={asset.width ?? undefined}
                            height={asset.height ?? undefined}
                            loading="lazy"
                            referrerPolicy="no-referrer"
                            className="max-h-64 w-auto max-w-full rounded-xl border border-line/60 bg-white/40 object-contain dark:bg-white/5"
                          />
                        </figure>
                      ) : null,
                    )}
                  </div>
                ) : null}

                {item.kind !== "MCQ" ? (
                  <div className="mt-3 rounded-2xl border border-white/50 bg-white/25 px-4 py-3.5 dark:border-white/10 dark:bg-white/5">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-brand-800 dark:text-brand-200">
                      {dict.results.yourResponse}
                    </p>
                    <p className="mt-1 whitespace-pre-wrap text-sm leading-7 text-ink">
                      {item.responseText?.trim() || dict.results.notAnswered}
                    </p>
                    {item.recordingSeconds !== null ? (
                      <p className="mt-2 text-xs text-ink-muted">{dict.results.audioNote}</p>
                    ) : null}
                  </div>
                ) : (
                <ul className="mt-3 space-y-2">
                  {item.options.map((option, optionIndex) => {
                    const selected = option.id === item.selectedOptionId;
                    const correct = option.id === item.correctOptionId;
                    return (
                      <li
                        key={option.id}
                        className={cn(
                          "flex items-start gap-3 rounded-xl border px-3.5 py-2.5 text-sm",
                          correct && "border-success-700/25 bg-success-50/70 dark:bg-success-700/15",
                          selected && !correct && "border-danger-700/25 bg-danger-50/70 dark:bg-danger-700/15",
                          !correct && !selected && "border-white/45 dark:border-white/10",
                        )}
                      >
                        <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border border-line/70 bg-white/35 text-[10px] font-semibold text-ink-muted dark:bg-white/5">
                          {String.fromCharCode(65 + optionIndex)}
                        </span>
                        <span className="flex-1 leading-6">{option.text}</span>
                        <span className="flex shrink-0 gap-1">
                          {correct ? <Badge tone="success">{dict.results.correctAnswer}</Badge> : null}
                          {selected ? <Badge tone={correct ? "success" : "danger"}>{dict.results.yourAnswer}</Badge> : null}
                        </span>
                      </li>
                    );
                  })}
                </ul>
                )}

                {item.kind === "MCQ" && item.selectedOptionId === null ? (
                  <p className="mt-2 text-xs text-ink-muted">{dict.results.notAnswered}</p>
                ) : null}

                <div className="mt-4 rounded-2xl border border-white/50 bg-white/25 px-4 py-3.5 dark:border-white/10 dark:bg-white/5">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-brand-800 dark:text-brand-200">
                    {dict.results.explanation}
                  </p>
                  <p className="mt-1 text-sm leading-7 text-ink" lang={item.language}>
                    {item.explanation}
                  </p>
                  {item.source ? (
                    <p className="mt-2 text-xs text-ink-muted">
                      {dict.results.source}:{" "}
                      {item.source.url ? (
                        <a
                          href={item.source.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="underline hover:text-ink"
                        >
                          {item.source.title}
                        </a>
                      ) : (
                        item.source.title
                      )}
                      {item.source.publisher ? ` · ${item.source.publisher}` : ""}
                      {item.source.year ? ` (${item.source.year})` : ""}
                    </p>
                  ) : null}
                </div>

                <div className="mt-4 border-t border-line/50 pt-3">
                  <SavedQuestionActions
                    questionId={item.questionId}
                    initialBookmarked={item.bookmarked}
                    initialNote={item.note}
                    labels={dict.saved}
                  />
                </div>
              </div>
            </Card>
          ))}
          {result.reviewAvailable && review.length === 0 ? (
            <Card className="p-6 text-sm text-ink-muted">{dict.results.reviewHint}</Card>
          ) : null}
        </div>
      </section>
    </div>
  );
}
