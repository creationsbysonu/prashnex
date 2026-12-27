"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { Alert, Badge, Button, Card } from "@prashnex/ui";
import type { Dictionary, Locale } from "@/i18n";
import { t } from "@/i18n";
import { ApiError, apiFetch } from "@/lib/client";
import { forumExamName } from "@/lib/forum";
import type {
  DailyExamDto,
  DailyQuestionDto,
  DailyQuizDto,
  DailyResponseResultDto,
} from "@/lib/types";

interface AnswerState {
  selectedOptionId?: string;
  pendingOptionId?: string;
  isCorrect?: boolean;
  error?: string;
}

function savedAnswers(quiz: DailyQuizDto | null): Record<string, AnswerState> {
  const result: Record<string, AnswerState> = {};
  if (!quiz) return result;
  for (const question of quiz.questions) {
    if (question.saved) {
      result[question.id] = {
        selectedOptionId: question.saved.selectedOptionId,
        isCorrect: question.saved.isCorrect,
      };
    }
  }
  return result;
}

export function DailyQuiz({
  locale,
  labels,
  exams,
  initialExamSlug,
  quiz,
  signedIn,
  personalized,
}: {
  locale: Locale;
  labels: Dictionary["daily"];
  exams: DailyExamDto[];
  initialExamSlug: string;
  quiz: DailyQuizDto | null;
  signedIn: boolean;
  personalized: boolean;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [answers, setAnswers] = useState<Record<string, AnswerState>>(() => savedAnswers(quiz));

  useEffect(() => {
    setAnswers(savedAnswers(quiz));
  }, [quiz?.day, quiz?.exam.slug]);

  const selectedExam = exams.find((exam) => exam.slug === initialExamSlug);
  const quizExam = quiz?.exam;
  const examName = quizExam
    ? forumExamName(quizExam, locale)
    : selectedExam
      ? forumExamName(selectedExam, locale)
      : "";
  const dayLabel = quiz ? formatDay(quiz.day, locale) : "";
  const questions = quiz?.questions ?? [];
  const answeredCount = questions.filter((question) => answers[question.id]?.selectedOptionId).length;
  const correctCount = questions.filter((question) => answers[question.id]?.isCorrect).length;

  function changeExam(nextSlug: string) {
    if (!nextSlug || nextSlug === initialExamSlug) return;
    startTransition(() => {
      router.push(`/${locale}/daily?exam=${encodeURIComponent(nextSlug)}`);
    });
  }

  async function choose(question: DailyQuestionDto, optionId: string) {
    if (answers[question.id]?.selectedOptionId || answers[question.id]?.pendingOptionId) return;
    if (!quiz?.signedIn) {
      setAnswers((current) => ({
        ...current,
        [question.id]: {
          selectedOptionId: optionId,
          isCorrect: optionId === question.correctOptionId,
        },
      }));
      return;
    }
    setAnswers((current) => ({
      ...current,
      [question.id]: { ...current[question.id], pendingOptionId: optionId, error: undefined },
    }));
    try {
      const result = await apiFetch<DailyResponseResultDto>("/daily/responses", {
        method: "POST",
        body: JSON.stringify({ questionId: question.id, selectedOptionId: optionId }),
      });
      setAnswers((current) => ({
        ...current,
        [question.id]: {
          selectedOptionId: result.selectedOptionId,
          isCorrect: result.isCorrect,
        },
      }));
    } catch (caught) {
      if (caught instanceof ApiError && caught.status === 401) {
        const returnTo = `/${locale}/daily?exam=${encodeURIComponent(initialExamSlug)}`;
        router.replace(`/${locale}/sign-in?returnTo=${encodeURIComponent(returnTo)}`);
        return;
      }
      setAnswers((current) => ({
        ...current,
        [question.id]: {
          ...current[question.id],
          pendingOptionId: undefined,
          error: caught instanceof ApiError ? caught.message : labels.saveError,
        },
      }));
    }
  }

  return (
    <div className="mt-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-t border-line pt-6">
        <div className="min-w-[220px]">
          <label
            htmlFor="daily-exam"
            className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted"
          >
            {labels.examLabel}
          </label>
          {exams.length > 1 ? (
            <select
              id="daily-exam"
              value={initialExamSlug}
              disabled={isPending}
              onChange={(event) => changeExam(event.target.value)}
              className="mt-1.5 h-10 w-full min-w-[240px] rounded-md border border-line bg-surface px-3 text-sm text-ink focus-visible:border-brand-600 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-600 disabled:opacity-60"
            >
              {exams.map((exam) => (
                <option key={exam.slug} value={exam.slug}>
                  {forumExamName(exam, locale)}
                </option>
              ))}
            </select>
          ) : (
            <p className="mt-1.5 font-display text-xl leading-tight tracking-[-0.02em] text-ink">
              {examName || labels.chooseExam}
            </p>
          )}
        </div>
        {quiz ? (
          <div className="text-left sm:text-right">
            <p className="text-xs font-medium text-ink-muted">{t(labels.dayLabel, { day: dayLabel })}</p>
            <p className="mt-1 text-xs text-ink-muted">
              {t(labels.questionsCount, { count: questions.length })}
            </p>
          </div>
        ) : null}
      </div>

      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs leading-5 text-ink-muted">
        {personalized ? <span>{labels.personalizedNote}</span> : null}
        <span>{labels.newSetNote}</span>
      </div>

      {!signedIn ? (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line/70 bg-surface px-4 py-3">
          <p className="text-xs leading-5 text-ink-muted">{labels.signInToSave}</p>
          <Link
            href={`/${locale}/sign-in?returnTo=${encodeURIComponent(
              `/${locale}/daily${initialExamSlug ? `?exam=${initialExamSlug}` : ""}`,
            )}`}
            className="inline-flex"
          >
            <Button size="sm" variant="secondary">
              {labels.signInCta}
            </Button>
          </Link>
        </div>
      ) : null}

      {isPending ? (
        <p className="mt-6 text-sm text-ink-muted" role="status">
          {labels.saving}
        </p>
      ) : null}

      {!quiz ? (
        <div className="mt-6">
          <Alert tone="warning" title={labels.loadError} />
        </div>
      ) : questions.length === 0 ? (
        <Card className="mt-6 border-dashed p-8 text-center">
          <p className="font-display text-2xl text-ink">{labels.noQuestionsTitle}</p>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-ink-muted">
            {labels.noQuestionsBody}
          </p>
        </Card>
      ) : (
        <>
          <div className="mt-6 space-y-5">
            {questions.map((question, index) => {
              const answer = answers[question.id] ?? {};
              const answered = Boolean(answer.selectedOptionId);
              const pendingOptionId = answer.pendingOptionId;
              return (
                <article
                  key={question.id}
                  className="rounded-lg border border-line bg-surface p-5 sm:p-6"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
                      {t(labels.questionLabel, { number: index + 1 })}
                    </span>
                    <Badge tone={difficultyTone(question.difficulty)}>
                      {difficultyLabel(question.difficulty, labels)}
                    </Badge>
                    {answered ? (
                      <Badge tone={answer.isCorrect ? "success" : "danger"}>
                        {answer.isCorrect ? labels.correct : labels.incorrect}
                      </Badge>
                    ) : null}
                  </div>

                  <h2 className="mt-3 font-display text-xl leading-snug tracking-[-0.015em] text-ink sm:text-2xl">
                    {question.stem}
                  </h2>

                  <div className="mt-4 grid gap-2" role="group" aria-label={question.stem}>
                    {question.options.map((option, optionIndex) => {
                      const isSelected = answer.selectedOptionId === option.id;
                      const isCorrectOption = option.id === question.correctOptionId;
                      const isPending = pendingOptionId === option.id;
                      let stateClass = "border-line bg-surface hover:border-brand-600/60";
                      if (answered) {
                        if (isCorrectOption) {
                          stateClass = "border-success-500 bg-success-50 text-success-700";
                        } else if (isSelected) {
                          stateClass = "border-danger-500 bg-danger-50 text-danger-700";
                        } else {
                          stateClass = "border-line bg-surface opacity-70";
                        }
                      } else if (isPending) {
                        stateClass = "border-brand-600 bg-brand-50";
                      }
                      return (
                        <button
                          key={option.id}
                          type="button"
                          disabled={answered || Boolean(pendingOptionId)}
                          aria-pressed={isSelected}
                          onClick={() => void choose(question, option.id)}
                          className={`flex w-full items-start gap-3 rounded-md border px-3 py-2.5 text-left text-sm leading-6 transition-colors disabled:cursor-default ${stateClass}`}
                        >
                          <span className="mt-px inline-flex size-5 shrink-0 items-center justify-center rounded-full border border-current text-[11px] font-bold">
                            {String.fromCharCode(65 + optionIndex)}
                          </span>
                          <span>{option.text}</span>
                        </button>
                      );
                    })}
                  </div>

                  {pendingOptionId ? (
                    <p className="mt-3 text-xs text-ink-muted" role="status">
                      {labels.saving}
                    </p>
                  ) : null}
                  {answer.error ? (
                    <p className="mt-3 text-xs text-danger-700" role="alert">
                      {answer.error}
                    </p>
                  ) : null}
                  {answered ? (
                    <div className="mt-4 border-t border-line pt-4">
                      <p className="text-xs leading-6 text-ink-muted">
                        <span className="font-semibold text-ink">
                          {answer.isCorrect ? labels.correct : labels.incorrect}
                        </span>
                        {" · "}
                        {labels.correctAnswer}:{" "}
                        {String.fromCharCode(
                          65 + Math.max(0, question.options.findIndex((o) => o.id === question.correctOptionId)),
                        )}{" "}
                        — {question.options.find((o) => o.id === question.correctOptionId)?.text}
                      </p>
                      <h3 className="mt-3 text-xs font-semibold uppercase tracking-[0.12em] text-ink-muted">
                        {labels.explanation}
                      </h3>
                      <p className="mt-1.5 text-sm leading-7 text-ink">{question.explanation}</p>
                      {quiz.signedIn ? (
                        <p className="mt-3 text-[11px] font-medium text-success-700">{labels.saved}</p>
                      ) : null}
                    </div>
                  ) : null}
                </article>
              );
            })}
          </div>

          {answeredCount > 0 ? (
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-surface px-4 py-3">
              <p className="text-sm font-semibold text-ink">
                {t(labels.resultSummary, { correct: correctCount, total: questions.length })}
              </p>
              {!quiz.signedIn ? (
                <Link
                  href={`/${locale}/sign-in?returnTo=${encodeURIComponent(
                    `/${locale}/daily${initialExamSlug ? `?exam=${initialExamSlug}` : ""}`,
                  )}`}
                  className="text-xs font-semibold text-brand-800 underline decoration-brand-700/30 underline-offset-4 hover:decoration-brand-700 dark:text-brand-200"
                >
                  {labels.guestSaveHint}
                </Link>
              ) : null}
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}

function formatDay(day: string, locale: Locale): string {
  const date = new Date(`${day}T12:00:00Z`);
  if (Number.isNaN(date.getTime())) return day;
  return date.toLocaleDateString(locale === "ne" ? "ne-NP" : "en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function difficultyLabel(difficulty: string, labels: Dictionary["daily"]): string {
  if (difficulty === "EASY") return labels.difficultyEasy;
  if (difficulty === "HARD") return labels.difficultyHard;
  return labels.difficultyMedium;
}

function difficultyTone(difficulty: string): "success" | "accent" | "brand" {
  if (difficulty === "EASY") return "success";
  if (difficulty === "HARD") return "accent";
  return "brand";
}
