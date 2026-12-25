"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { cn } from "@prashnex/ui";
import { AnimatedNumber } from "@/components/motion/animated-number";
import { SavedQuestionActions } from "@/components/saved-question-actions";
import { LottiePlayer } from "@/components/motion/lottie-player";
import studyLoader from "@/components/motion/animations/study-loader.json";
import { ApiError, apiFetch } from "@/lib/client";
import { formatNumber, t, type Dictionary, type Locale } from "@/i18n";
import type { ResultDto, ToeflReportDto } from "@/lib/types";

type Filter = "all" | "incorrect" | "skipped";

function formatBand(band: number | null, locale: Locale): string {
  if (band === null) return "—";
  return formatNumber(band, locale);
}

/** ETS-style TOEFL iBT 2026 score report: overall band, CEFR, four section bands. */
function ToeflReportPanel({
  report,
  result,
  locale,
  dict,
  score,
}: {
  report: ToeflReportDto;
  result: ResultDto;
  locale: Locale;
  dict: Dictionary;
  score: ResultDto["score"];
}) {
  const overall = report.overall;
  return (
    <>
      <div className="border-b border-[#e7e7e1] px-4 py-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div data-result-hero>
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#6b7280]">
              {dict.results.toeflOverall}
            </p>
            <p className="mt-1 flex flex-wrap items-baseline gap-2">
              <span className="text-[52px] font-bold leading-none tabular-nums tracking-[-0.02em] text-[#111827]">
                {formatBand(overall.band, locale)}
              </span>
              <span className="text-[15px] font-semibold text-[#4b5563]">
                {dict.results.toeflBandOf}
              </span>
              {overall.cefr ? (
                <span className="border border-[var(--exam-accent)]/30 bg-[#eef4fb] px-2 py-0.5 text-[12px] font-bold text-[var(--exam-accent)]">
                  CEFR {overall.cefr}
                </span>
              ) : null}
            </p>
            {overall.comparable120 !== null ? (
              <p className="mt-2 text-[11px] text-[#4b5563]">
                {dict.results.toeflComparable}:{" "}
                <span className="font-semibold tabular-nums text-[#111827]">
                  {formatNumber(overall.comparable120, locale)}
                </span>
                {overall.legacyMin !== null && overall.legacyMax !== null ? (
                  <span className="text-[#6b7280]">
                    {" "}
                    ({overall.legacyMin}–{overall.legacyMax})
                  </span>
                ) : null}
              </p>
            ) : (
              <p className="mt-2 text-[11px] text-[#8a5a1f]">{dict.results.toeflOverallPending}</p>
            )}
          </div>
          <dl className="flex flex-wrap gap-x-8 gap-y-3 text-[11px]" data-result-hero>
            <div>
              <dt className="font-semibold uppercase tracking-[0.13em] text-[#6b7280]">
                {dict.results.testDate}
              </dt>
              <dd className="mt-0.5 text-[13px] font-semibold tabular-nums text-[#111827]">
                {formatDate(result.submittedAt, locale)}
              </dd>
            </div>
            <div>
              <dt className="font-semibold uppercase tracking-[0.13em] text-[#6b7280]">
                {dict.results.time}
              </dt>
              <dd className="mt-0.5 text-[13px] font-semibold tabular-nums text-[#111827]">
                {formatTime(score.timeSpentSeconds)}
              </dd>
            </div>
            <div>
              <dt className="font-semibold uppercase tracking-[0.13em] text-[#6b7280]">
                {dict.results.accuracy}
              </dt>
              <dd className="mt-0.5 text-[13px] font-semibold tabular-nums text-[#111827]">
                {formatNumber(score.accuracy, locale)}%
              </dd>
            </div>
          </dl>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px]" data-result-hero>
          {overall.status === "scored" && report.validated ? (
            <span className="border border-[#2f6b47]/30 bg-[#eef6ef] px-2 py-0.5 font-semibold text-[#2f6b47]">
              ✓ {dict.results.toeflValidated}
            </span>
          ) : null}
          {report.validationIssues.length > 0 ? (
            <span
              role="alert"
              className="border border-[#b3261e]/30 bg-[#fdf3f2] px-2 py-0.5 font-semibold text-[#b3261e]"
            >
              {dict.results.toeflInvalid}: {report.validationIssues.join(" ")}
            </span>
          ) : null}
          <p className="text-[#6b7280]">{dict.results.toeflStandardNote}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 divide-x divide-y divide-[#e7e7e1] border-b border-[#e7e7e1] sm:grid-cols-4 sm:divide-y-0">
        {report.sections.map((section) => {
          const rated = section.openTasks.filter((task) => task.selfScore !== null).length;
          return (
            <div key={section.key} className="px-4 py-4 sm:px-6" data-result-card>
              <div className="flex items-center justify-between gap-2">
                <p className="text-[9.5px] font-semibold uppercase tracking-[0.15em] text-[#6b7280]">
                  {section.label}
                </p>
                {section.cefr ? (
                  <span className="text-[10px] font-bold text-[var(--exam-accent)]">
                    {section.cefr}
                  </span>
                ) : null}
              </div>
              <p className="mt-1.5 flex items-baseline gap-1">
                <span className="text-[30px] font-bold leading-none tabular-nums text-[#111827]">
                  {formatBand(section.band, locale)}
                </span>
                <span className="text-[11px] font-semibold text-[#6b7280]">
                  / 6
                </span>
              </p>
              {section.band !== null ? (
                <div className="mt-2 h-1.5 w-full bg-[#ecece6]" aria-hidden="true">
                  <div
                    className="h-full bg-[var(--exam-accent)]"
                    style={{ width: `${Math.max(0, Math.min(100, (section.band / 6) * 100))}%` }}
                  />
                </div>
              ) : null}
              {section.status === "pending_review" ? (
                <p className="mt-2 text-[10.5px] leading-4 text-[#8a5a1f]">
                  {dict.results.toeflPending}
                </p>
              ) : null}
              {section.raw !== null ? (
                <p className="mt-1.5 text-[10.5px] tabular-nums text-[#6b7280]">
                  {dict.results.toeflRaw}: {section.raw}/{section.maxRaw}
                </p>
              ) : null}
              {section.openTasks.length > 0 ? (
                <p className="mt-1 text-[10.5px] tabular-nums text-[#6b7280]">
                  {t(dict.results.toeflOpenTasksProgress, {
                    scored: rated,
                    total: section.openTasks.length,
                  })}
                </p>
              ) : null}
            </div>
          );
        })}
      </div>
    </>
  );
}

/** Learner records an ETS 0–5 rubric score for a TOEFL speaking or writing response. */
function OpenSelfAssessment({
  attemptId,
  item,
  dict,
  onSaved,
}: {
  attemptId: string;
  item: ResultDto["review"][number];
  dict: Dictionary;
  onSaved: (result: ResultDto) => void;
}) {
  const rubricLabels = [
    dict.results.toeflRubric0,
    dict.results.toeflRubric1,
    dict.results.toeflRubric2,
    dict.results.toeflRubric3,
    dict.results.toeflRubric4,
    dict.results.toeflRubric5,
  ];
  const [selected, setSelected] = useState<number | null>(item.selfScore);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setSelected(item.selfScore);
  }, [item.selfScore]);

  async function save() {
    if (selected === null) return;
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const updated = await apiFetch<ResultDto>(
        `/attempts/${attemptId}/open-responses/${item.attemptQuestionId}/score`,
        { method: "PUT", body: JSON.stringify({ score: selected }) },
      );
      onSaved(updated);
      setNotice(dict.results.toeflSelfSaved);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : dict.results.toeflSelfError);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <p className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-[var(--exam-accent)]">
        {dict.results.toeflSelfAssessTitle}
      </p>
      <p className="mt-1 text-[11.5px] leading-5 text-[#4b5563]">
        {dict.results.toeflSelfAssessHint}
      </p>
      <div role="radiogroup" aria-label={dict.results.toeflSelfAssessTitle} className="mt-2 flex flex-wrap gap-1.5">
        {rubricLabels.map((label, value) => (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={selected === value}
            title={label}
            onClick={() => {
              setSelected(value);
              setNotice(null);
              setError(null);
            }}
            className={cn(
              "h-8 min-w-9 border px-2.5 text-[12px] font-bold tabular-nums transition-colors",
              selected === value
                ? "border-[var(--exam-accent)] bg-[var(--exam-accent)] text-white"
                : "border-[#c9c9c2] bg-white text-[#1f2937] hover:bg-[#ecece6]",
            )}
          >
            {value}
          </button>
        ))}
      </div>
      <p className="mt-1.5 text-[11px] text-[#6b7280]">
        {selected === null ? dict.results.toeflSelfAssessHint : rubricLabels[selected]}
      </p>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => void save()}
          disabled={selected === null || saving}
          className="inline-flex h-8 items-center justify-center border border-[var(--exam-accent)] bg-[var(--exam-accent)] px-3.5 text-[11.5px] font-semibold text-white transition-colors hover:border-[var(--exam-accent-dark)] hover:bg-[var(--exam-accent-dark)] disabled:cursor-not-allowed disabled:opacity-40"
        >
          {saving ? dict.results.toeflSelfSaving : dict.results.toeflSelfSave}
        </button>
        {notice ? (
          <span role="status" className="text-[11px] font-semibold text-[#2f6b47]">
            {notice}
          </span>
        ) : null}
        {error ? (
          <span role="alert" className="text-[11px] font-semibold text-[#b3261e]">
            {error}
          </span>
        ) : null}
      </div>
    </div>
  );
}

function formatTime(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  return `${minutes}m ${remainder}s`;
}

function formatDate(value: string | null, locale: Locale): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString(locale === "ne" ? "ne-NP" : "en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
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
        y: 14,
        autoAlpha: 0,
        duration: 0.6,
        stagger: 0.06,
        ease: "power3.out",
        clearProps: "opacity,visibility,transform",
      });
      gsap.from("[data-result-card]", {
        y: 20,
        autoAlpha: 0,
        duration: 0.7,
        stagger: 0.08,
        delay: 0.1,
        ease: "power3.out",
        clearProps: "opacity,visibility,transform",
      });
    },
    { dependencies: [result], scope: rootRef },
  );

  if (error) {
    return (
      <div className="mx-auto w-full max-w-[1180px] px-4 py-12 sm:px-6">
        <div className="border border-[#b3261e]/30 bg-[#fdf3f2] px-4 py-3 text-sm text-[#b3261e]">
          <p className="font-semibold">{error}</p>
          <Link href={`/${locale}/dashboard`} className="mt-1 inline-block underline">
            {dict.common.backToDashboard}
          </Link>
        </div>
      </div>
    );
  }

  if (!result) {
    return (
      <div className="flex flex-col items-center gap-4 py-20 text-center">
        <LottiePlayer animationData={studyLoader} className="size-24 dark:brightness-150" loop />
        <p className="text-sm text-ink-muted" role="status">
          {dict.common.loading}
        </p>
      </div>
    );
  }

  const { score } = result;
  const slug = result.template?.slug ?? "";
  const exam =
    slug.startsWith("toefl")
      ? "toefl"
      : slug.startsWith("gre")
        ? "gre"
        : slug.startsWith("nec")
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
  const necPassed = exam === "nec" && score.percentage >= 50;
  const incorrectCount = result.review.filter(
    (item) => item.kind === "MCQ" && item.selectedOptionId !== null && !item.isCorrect,
  ).length;
  const skippedCount = result.review.filter(
    (item) => item.kind === "MCQ" && item.selectedOptionId === null,
  ).length;

  const actionClass =
    "inline-flex h-9 items-center justify-center border px-4 text-[12px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--exam-accent)] focus-visible:ring-offset-1";

  return (
    <div
      ref={rootRef}
      className="min-h-[80vh] bg-[#f1f1ed] text-[#111827]"
      style={{ ...examVars, fontFamily: "Arial, 'Helvetica Neue', Helvetica, sans-serif" }}
    >
      <div className="mx-auto w-full max-w-[1180px] px-4 py-5 sm:px-6 sm:py-8">
        {/* ETS-style score report masthead */}
        <div className="border border-[#cfcfc8] bg-white">
          <header className="flex flex-wrap items-center gap-x-4 gap-y-2 bg-[var(--exam-bar)] px-4 py-3 text-white sm:px-6">
            <div className="flex items-baseline gap-2">
              <span className="text-[17px] font-bold tracking-[0.14em]">{brand}</span>
              <span className="hidden text-[10px] uppercase tracking-[0.16em] text-white/65 sm:inline">
                {exam === "toefl"
                  ? "Practice Test"
                  : exam === "gre"
                    ? "General Test"
                    : exam === "nec"
                      ? "Licence Exam"
                      : "Practice"}
              </span>
            </div>
            <span className="h-4 w-px bg-white/25" aria-hidden="true" />
            <p className="min-w-0 truncate text-[12px] text-white/90" data-result-hero>
              {dict.results.scoreReport}
            </p>
            <span className="ml-auto text-[10px] uppercase tracking-[0.14em] text-white/65">
              {result.template?.name ?? dict.results.title}
            </span>
          </header>

          {result.toefl ? (
            <ToeflReportPanel
              report={result.toefl}
              result={result}
              locale={locale}
              dict={dict}
              score={score}
            />
          ) : (
            <>
          <div className="border-b border-[#e7e7e1] px-4 py-4 sm:px-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div data-result-hero>
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#6b7280]">
                  {dict.results.totalScore}
                </p>
                <p className="mt-1 flex items-baseline gap-2">
                  <span className="text-[52px] font-bold leading-none tabular-nums tracking-[-0.02em] text-[#111827]">
                    <AnimatedNumber value={Math.round(score.percentage)} locale={locale} suffix="%" />
                  </span>
                  <span className="text-[15px] font-semibold tabular-nums text-[#4b5563]">
                    {formatNumber(score.score, locale)} / {formatNumber(score.maxScore, locale)}{" "}
                    {dict.results.score.toLowerCase()}
                  </span>
                </p>
              </div>
              <dl className="flex flex-wrap gap-x-8 gap-y-3 text-[11px]" data-result-hero>
                <div>
                  <dt className="font-semibold uppercase tracking-[0.13em] text-[#6b7280]">
                    {dict.results.testDate}
                  </dt>
                  <dd className="mt-0.5 text-[13px] font-semibold tabular-nums text-[#111827]">
                    {formatDate(result.submittedAt, locale)}
                  </dd>
                </div>
                <div>
                  <dt className="font-semibold uppercase tracking-[0.13em] text-[#6b7280]">
                    {dict.results.time}
                  </dt>
                  <dd className="mt-0.5 text-[13px] font-semibold tabular-nums text-[#111827]">
                    {formatTime(score.timeSpentSeconds)}
                  </dd>
                </div>
                <div>
                  <dt className="font-semibold uppercase tracking-[0.13em] text-[#6b7280]">
                    {dict.results.accuracy}
                  </dt>
                  <dd className="mt-0.5 text-[13px] font-semibold tabular-nums text-[#111827]">
                    {formatNumber(score.accuracy, locale)}%
                  </dd>
                </div>
              </dl>
            </div>
            {exam === "nec" ? (
              <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px]" data-result-hero>
                <span
                  className={cn(
                    "border px-2 py-0.5 font-semibold",
                    necPassed
                      ? "border-[#2f6b47]/30 bg-[#eef6ef] text-[#2f6b47]"
                      : "border-[#b3261e]/30 bg-[#fdf3f2] text-[#b3261e]",
                  )}
                >
                  {necPassed ? dict.results.necPass : dict.results.necFail}
                </span>
                <span className="text-[#4b5563]">{dict.results.necPassMark}</span>
                <span className="text-[#6b7280]">{dict.results.necStandardNote}</span>
              </div>
            ) : (
              <p className="mt-3 text-[10.5px] text-[#6b7280]" data-result-hero>
                {dict.results.scoreReportNote}
              </p>
            )}
          </div>

          {/* Score band table */}
          <div className="grid grid-cols-2 divide-x divide-y divide-[#e7e7e1] border-b border-[#e7e7e1] sm:grid-cols-4 sm:divide-y-0">
            {[
              { label: dict.results.correct, value: score.correct, tone: "text-[#2f6b47]" },
              { label: dict.results.incorrect, value: score.incorrect, tone: "text-[#b3261e]" },
              { label: dict.results.skipped, value: score.skipped, tone: "text-[#6b7280]" },
              { label: dict.results.marked, value: score.markedForReview, tone: "text-[#8a5a1f]" },
            ].map((item) => (
              <div key={item.label} className="px-4 py-3.5 sm:px-6" data-result-card>
                <p className="text-[9.5px] font-semibold uppercase tracking-[0.15em] text-[#6b7280]">
                  {item.label}
                </p>
                <p className={cn("mt-1 text-[28px] font-bold leading-none tabular-nums", item.tone)}>
                  {formatNumber(item.value, locale)}
                </p>
              </div>
            ))}
          </div>
            </>
          )}
        </div>

        <div className="mt-5 grid gap-5 lg:grid-cols-[1.15fr_0.85fr]">
          <section className="border border-[#cfcfc8] bg-white" data-result-card>
            <h2 className="border-b border-[#e7e7e1] bg-[#fafaf7] px-4 py-2.5 text-[10px] font-semibold uppercase tracking-[0.15em] text-[#6b7280] sm:px-6">
              {dict.results.sectionPerformance}
            </h2>
            <div className="px-4 py-4 sm:px-6">
              {score.topics.length === 0 ? (
                <p className="text-sm text-[#6b7280]">{dict.results.noResult}</p>
              ) : (
                <table className="w-full text-[12px]">
                  <thead>
                    <tr className="border-b border-[#e7e7e1] text-left text-[9.5px] uppercase tracking-[0.13em] text-[#6b7280]">
                      <th className="pb-1.5 font-semibold">{dict.results.topicsTitle}</th>
                      <th className="pb-1.5 text-right font-semibold">{dict.results.correct}</th>
                      <th className="pb-1.5 text-right font-semibold">{dict.results.scoreScale}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#eeeeea]">
                    {score.topics.map((topic) => (
                      <tr key={topic.topicId}>
                        <td className="py-2 pr-3">
                          <p className="font-semibold text-[#111827]">{topic.topicName ?? "Topic"}</p>
                          <div className="mt-1.5 h-1.5 w-full bg-[#ecece6]" aria-hidden="true">
                            <div
                              className="h-full bg-[var(--exam-accent)]"
                              style={{ width: `${Math.max(0, Math.min(100, topic.accuracy))}%` }}
                            />
                          </div>
                        </td>
                        <td className="py-2 text-right tabular-nums text-[#4b5563]">
                          {topic.correct}/{topic.total}
                        </td>
                        <td className="py-2 text-right font-semibold tabular-nums text-[#111827]">
                          {Math.round(topic.accuracy)}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </section>

          <section className="border border-[#cfcfc8] bg-white" data-result-card>
            <h2 className="border-b border-[#e7e7e1] bg-[#fafaf7] px-4 py-2.5 text-[10px] font-semibold uppercase tracking-[0.15em] text-[#6b7280] sm:px-6">
              {dict.results.performanceSummary}
            </h2>
            <div className="px-4 py-4 sm:px-6">
              <dl className="divide-y divide-[#eeeeea] text-[12px]">
                <div className="flex items-center justify-between py-2">
                  <dt className="text-[#4b5563]">{dict.results.percentile}</dt>
                  <dd className="font-semibold tabular-nums text-[#111827]">
                    {score.percentile === null ? "—" : `${score.percentile}`}
                  </dd>
                </div>
                <div className="flex items-center justify-between py-2">
                  <dt className="text-[#4b5563]">{dict.results.correct}</dt>
                  <dd className="font-semibold tabular-nums text-[#111827]">
                    {score.correct} / {score.correct + score.incorrect + score.skipped}
                  </dd>
                </div>
                <div className="flex items-center justify-between py-2">
                  <dt className="text-[#4b5563]">{dict.results.time}</dt>
                  <dd className="font-semibold tabular-nums text-[#111827]">
                    {formatTime(score.timeSpentSeconds)}
                  </dd>
                </div>
              </dl>
              {score.percentile === null ? (
                <p className="mt-2 text-[10.5px] leading-4 text-[#6b7280]">
                  {dict.results.percentileNote}
                </p>
              ) : null}
              <div className="mt-4 flex flex-wrap gap-2 border-t border-[#e7e7e1] pt-4">
                <Link
                  href={`/${locale}/practice?mode=mistakes`}
                  className={cn(
                    actionClass,
                    "border-[var(--exam-accent)] bg-[var(--exam-accent)] text-white hover:border-[var(--exam-accent-dark)] hover:bg-[var(--exam-accent-dark)]",
                  )}
                >
                  {dict.results.practiceMistakes}
                </Link>
                <Link
                  href={`/${locale}/dashboard`}
                  className={cn(
                    actionClass,
                    "border-[#b9b9b3] bg-[#f7f7f3] text-[#1f2937] hover:bg-[#ecece6]",
                  )}
                >
                  {dict.results.backDashboard}
                </Link>
              </div>
            </div>
          </section>
        </div>

        {/* Question review */}
        <section className="mt-5 border border-[#cfcfc8] bg-white">
          <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#e7e7e1] bg-[#fafaf7] px-4 py-3 sm:px-6">
            <div>
              <h2 className="text-[14px] font-bold text-[#111827]">{dict.results.reviewTitle}</h2>
              <p className="mt-0.5 text-[11px] text-[#6b7280]">{dict.results.reviewHint}</p>
            </div>
            <div
              className="flex flex-wrap gap-1.5"
              role="tablist"
              aria-label={dict.results.reviewTitle}
            >
              {(
                [
                  { id: "all", label: dict.results.all, count: result.review.length },
                  { id: "incorrect", label: dict.results.incorrectOnly, count: incorrectCount },
                  { id: "skipped", label: dict.results.skippedOnly, count: skippedCount },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={filter === tab.id}
                  onClick={() => setFilter(tab.id)}
                  className={cn(
                    "border px-3 py-1.5 text-[11px] font-semibold transition-colors",
                    filter === tab.id
                      ? "border-[var(--exam-accent)] bg-[var(--exam-accent)] text-white"
                      : "border-[#c9c9c2] bg-white text-[#4b5563] hover:bg-[#ecece6]",
                  )}
                >
                  {tab.label} ({tab.count})
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-4 px-4 py-4 sm:px-6 sm:py-5">
            {result.explanationWithheld ? (
              <div className="border border-[#b47c32]/30 bg-[#fdf6e8] px-3.5 py-2.5 text-[12px] text-[#8a5a1f]">
                {dict.results.withheld}
              </div>
            ) : null}
            {!result.reviewAvailable ? (
              <div className="border border-[#b47c32]/30 bg-[#fdf6e8] px-3.5 py-2.5 text-[12px] text-[#8a5a1f]">
                {dict.results.withheld}
              </div>
            ) : null}

            {review.map((item) => (
              <article key={item.attemptQuestionId} className="border border-[#d6d6cf] bg-white">
                <header className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e7e7e1] bg-[#fafaf7] px-3.5 py-2">
                  <div className="flex flex-wrap items-center gap-2 text-[10px] font-semibold">
                    <span className="text-[#111827]">#{item.position + 1}</span>
                    <span className="border border-[#d6d6cf] bg-white px-1.5 py-0.5 uppercase tracking-[0.08em] text-[#4b5563]">
                      {item.topic.name}
                    </span>
                    <span className="border border-[#d6d6cf] bg-white px-1.5 py-0.5 uppercase tracking-[0.08em] text-[#6b7280]">
                      {item.difficulty.toLowerCase()}
                    </span>
                    {item.language === "ne" ? (
                      <span className="border border-[var(--exam-accent)]/30 bg-[#eef4fb] px-1.5 py-0.5 text-[var(--exam-accent)]">
                        नेपाली
                      </span>
                    ) : null}
                  </div>
                  <span
                    className={cn(
                      "border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em]",
                      item.kind !== "MCQ"
                        ? "border-[var(--exam-accent)]/30 bg-[#eef4fb] text-[var(--exam-accent)]"
                        : item.selectedOptionId === null
                          ? "border-[#c9c9c2] bg-white text-[#6b7280]"
                          : item.isCorrect
                            ? "border-[#2f6b47]/30 bg-[#eef6ef] text-[#2f6b47]"
                            : "border-[#b3261e]/30 bg-[#fdf3f2] text-[#b3261e]",
                    )}
                  >
                    {item.kind !== "MCQ"
                      ? dict.results.notScored
                      : item.selectedOptionId === null
                        ? dict.results.skipped
                        : item.isCorrect
                          ? dict.results.correct
                          : dict.results.incorrect}
                  </span>
                </header>

                <div className="px-3.5 py-3.5 sm:px-5">
                  <h3 className="whitespace-pre-line text-[14px] leading-6 text-[#111827]" lang={item.language}>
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
                              className="max-h-64 w-auto max-w-full border border-[#d6d6cf] bg-white object-contain"
                            />
                          </figure>
                        ) : null,
                      )}
                    </div>
                  ) : null}

                  {item.kind !== "MCQ" ? (
                    <div className="mt-3 border border-[#d6d6cf] bg-[#fafaf7] px-3.5 py-3">
                      <p className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-[var(--exam-accent)]">
                        {dict.results.yourResponse}
                      </p>
                      <p className="mt-1 whitespace-pre-wrap text-[13px] leading-6 text-[#111827]">
                        {item.responseText?.trim() || dict.results.notAnswered}
                      </p>
                      {item.recordingSeconds !== null ? (
                        <p className="mt-2 text-[11px] text-[#6b7280]">{dict.results.audioNote}</p>
                      ) : null}
                      {result.toefl ? (
                        <div className="mt-3 border-t border-[#e7e7e1] pt-3">
                          <OpenSelfAssessment
                            attemptId={attemptId}
                            item={item}
                            dict={dict}
                            onSaved={setResult}
                          />
                        </div>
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
                              "flex items-start gap-3 border px-3 py-2.5 text-[13px]",
                              correct && "border-[#2f6b47]/40 bg-[#eef6ef]",
                              selected && !correct && "border-[#b3261e]/35 bg-[#fdf3f2]",
                              !correct && !selected && "border-[#d6d6cf] bg-white",
                            )}
                          >
                            <span
                              className={cn(
                                "mt-0.5 grid size-[18px] shrink-0 place-items-center rounded-full border text-[10px] font-bold",
                                correct
                                  ? "border-[#2f6b47] bg-[#2f6b47] text-white"
                                  : selected
                                    ? "border-[#b3261e] bg-[#b3261e] text-white"
                                    : "border-[#9a9a92] bg-white text-[#4b5563]",
                              )}
                              aria-hidden="true"
                            >
                              {String.fromCharCode(65 + optionIndex)}
                            </span>
                            <span className="flex-1 leading-6 text-[#111827]">{option.text}</span>
                            <span className="flex shrink-0 flex-wrap justify-end gap-1">
                              {correct ? (
                                <span className="border border-[#2f6b47]/30 bg-white px-1.5 py-0.5 text-[9.5px] font-semibold uppercase tracking-[0.08em] text-[#2f6b47]">
                                  {dict.results.correctAnswer}
                                </span>
                              ) : null}
                              {selected ? (
                                <span
                                  className={cn(
                                    "border bg-white px-1.5 py-0.5 text-[9.5px] font-semibold uppercase tracking-[0.08em]",
                                    correct
                                      ? "border-[#2f6b47]/30 text-[#2f6b47]"
                                      : "border-[#b3261e]/30 text-[#b3261e]",
                                  )}
                                >
                                  {dict.results.yourAnswer}
                                </span>
                              ) : null}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  )}

                  {item.kind === "MCQ" && item.selectedOptionId === null ? (
                    <p className="mt-2 text-[11px] text-[#6b7280]">{dict.results.notAnswered}</p>
                  ) : null}

                  <div className="mt-3.5 border border-[#d6d6cf] bg-[#fafaf7] px-3.5 py-3">
                    <p className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-[var(--exam-accent)]">
                      {dict.results.explanation}
                    </p>
                    <p className="mt-1 text-[13px] leading-6 text-[#1f2937]" lang={item.language}>
                      {item.explanation}
                    </p>
                    {item.source ? (
                      <p className="mt-2 text-[11px] text-[#6b7280]">
                        {dict.results.source}:{" "}
                        {item.source.url ? (
                          <a
                            href={item.source.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="underline hover:text-[#111827]"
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

                  <div className="mt-3.5 border-t border-[#e7e7e1] pt-3">
                    <SavedQuestionActions
                      questionId={item.questionId}
                      initialBookmarked={item.bookmarked}
                      initialNote={item.note}
                      labels={dict.saved}
                    />
                  </div>
                </div>
              </article>
            ))}
            {result.reviewAvailable && review.length === 0 ? (
              <p className="border border-[#d6d6cf] bg-[#fafaf7] px-4 py-5 text-[13px] text-[#6b7280]">
                {dict.results.reviewHint}
              </p>
            ) : null}
          </div>
        </section>
      </div>
    </div>
  );
}
