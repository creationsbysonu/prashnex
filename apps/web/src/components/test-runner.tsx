"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { Alert, Badge, Button } from "@prashnex/ui";
import { LottiePlayer } from "@/components/motion/lottie-player";
import studyLoader from "@/components/motion/animations/study-loader.json";
import { cn } from "@prashnex/ui";
import { ApiError, apiFetch } from "@/lib/client";
import { t, type Dictionary, type Locale } from "@/i18n";
import type { AttemptDto } from "@/lib/types";
import { SpeakingTask, WritingTask } from "@/components/open-task";
import { SavedQuestionActions } from "@/components/saved-question-actions";

interface AnswerState {
  selectedOptionId: string | null;
  responseText: string | null;
  recordingSeconds: number | null;
  markedForReview: boolean;
  revision: number;
}

interface Draft {
  answers: Record<string, AnswerState>;
  savedAt: string;
}

const draftKey = (id: string) => `prashnex:attempt:${id}`;

function formatDuration(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

export function TestRunner({
  attemptId,
  locale,
  dict,
}: {
  attemptId: string;
  locale: Locale;
  dict: Dictionary;
}) {
  const router = useRouter();
  const [attempt, setAttempt] = useState<AttemptDto | null>(null);
  const [answers, setAnswers] = useState<Record<string, AnswerState>>({});
  const [index, setIndex] = useState(0);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(0);
  const [offline, setOffline] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [paletteOpen, setPaletteOpen] = useState(false);

  const answersRef = useRef<Record<string, AnswerState>>({});
  const dirtyRef = useRef<Set<string>>(new Set());
  const timersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
  const autoSubmittedRef = useRef(false);
  const confirmButtonRef = useRef<HTMLButtonElement>(null);
  const questionContentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const data = await apiFetch<AttemptDto>(`/attempts/${attemptId}`);
        if (!active) return;
        if (data.status !== "IN_PROGRESS") {
          router.replace(`/${locale}/results/${attemptId}`);
          return;
        }
        const serverAnswers: Record<string, AnswerState> = {};
        for (const question of data.questions) {
          serverAnswers[question.attemptQuestionId] = {
            selectedOptionId: question.selectedOptionId,
            responseText: question.responseText,
            recordingSeconds: question.recordingSeconds,
            markedForReview: question.markedForReview,
            revision: question.revision,
          };
        }

        try {
          const raw = window.localStorage.getItem(draftKey(attemptId));
          if (raw) {
            const draft = JSON.parse(raw) as Draft;
            for (const [questionId, answer] of Object.entries(draft.answers)) {
              const server = serverAnswers[questionId];
              if (!server) continue;
              if (answer.revision > server.revision) {
                serverAnswers[questionId] = answer;
                dirtyRef.current.add(questionId);
              }
            }
          }
        } catch {
          // A corrupt draft must never block the attempt.
        }

        setAttempt(data);
        setAnswers(serverAnswers);
        setOffline(!navigator.onLine);
      } catch (caught) {
        if (!active) return;
        if (caught instanceof ApiError && caught.status === 401) {
          router.replace(`/${locale}/sign-in?returnTo=/${locale}/practice/session/${attemptId}`);
          return;
        }
        setLoadError(dict.runner.notFound);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [attemptId]);

  useEffect(() => {
    if (!attempt) return;
    try {
      window.localStorage.setItem(
        draftKey(attemptId),
        JSON.stringify({ answers, savedAt: new Date().toISOString() } satisfies Draft),
      );
    } catch {
      // Storage can be unavailable (private mode); server autosave still applies.
    }
  }, [answers, attempt, attemptId]);

  const question = attempt?.questions[index];

  const counts = useMemo(() => {
    const values = Object.values(answers);
    const answered = values.filter(
      (answer) =>
        answer.selectedOptionId !== null ||
        Boolean(answer.responseText?.trim()) ||
        answer.recordingSeconds !== null,
    ).length;
    const marked = values.filter((answer) => answer.markedForReview).length;
    const total = attempt?.questions.length ?? 0;
    return { answered, marked, unanswered: total - answered, total };
  }, [answers, attempt]);

  const remaining =
    attempt?.expiresAt !== null && attempt?.expiresAt !== undefined
      ? Math.max(0, Math.floor((Date.parse(attempt.expiresAt) - now) / 1000))
      : null;
  const expired = remaining !== null && remaining <= 0;

  const saveAnswer = useCallback(
    async (attemptQuestionId: string) => {
      const answer = answersRef.current[attemptQuestionId];
      if (!answer) return;
      const revision = answer.revision;
      setSaving((current) => current + 1);
      try {
        await apiFetch(`/attempts/${attemptId}/answers/${attemptQuestionId}`, {
          method: "PUT",
          body: JSON.stringify({
            selectedOptionId: answer.selectedOptionId,
            responseText: answer.responseText,
            recordingSeconds: answer.recordingSeconds,
            markedForReview: answer.markedForReview,
            revision,
            confidence: null,
          }),
        });
        if (answersRef.current[attemptQuestionId]?.revision === revision) {
          dirtyRef.current.delete(attemptQuestionId);
        }
        setSaveError(false);
        setOffline(!navigator.onLine);
      } catch {
        setSaveError(true);
        setOffline(!navigator.onLine);
      } finally {
        setSaving((current) => Math.max(0, current - 1));
      }
    },
    [attemptId],
  );

  const scheduleSave = useCallback(
    (attemptQuestionId: string) => {
      dirtyRef.current.add(attemptQuestionId);
      const existing = timersRef.current.get(attemptQuestionId);
      if (existing) clearTimeout(existing);
      const timer = setTimeout(() => {
        void saveAnswer(attemptQuestionId);
      }, 350);
      timersRef.current.set(attemptQuestionId, timer);
    },
    [saveAnswer],
  );

  function updateAnswer(
    attemptQuestionId: string,
    update: Partial<
      Pick<
        AnswerState,
        "selectedOptionId" | "markedForReview" | "responseText" | "recordingSeconds"
      >
    >,
  ) {
    setAnswers((current) => {
      const previous = current[attemptQuestionId] ?? {
        selectedOptionId: null,
        responseText: null,
        recordingSeconds: null,
        markedForReview: false,
        revision: 0,
      };
      const next = { ...previous, ...update, revision: previous.revision + 1 };
      answersRef.current = { ...current, [attemptQuestionId]: next };
      return answersRef.current;
    });
    scheduleSave(attemptQuestionId);
  }

  const submit = useCallback(
    async (automatic: boolean) => {
      if (submitting) return;
      if (automatic && autoSubmittedRef.current) return;
      setSubmitting(true);
      setSubmitError(null);
      if (automatic) autoSubmittedRef.current = true;

      for (const timer of timersRef.current.values()) clearTimeout(timer);
      timersRef.current.clear();

      try {
        await Promise.all([...dirtyRef.current].map((questionId) => saveAnswer(questionId)));
        await apiFetch(`/attempts/${attemptId}/submit`, {
          method: "POST",
          body: JSON.stringify({ confirm: true }),
        });
        router.replace(`/${locale}/results/${attemptId}`);
        router.refresh();
      } catch (caught) {
        if (caught instanceof ApiError && caught.status === 409) {
          router.replace(`/${locale}/results/${attemptId}`);
          return;
        }
        setSubmitError(
          automatic
            ? `${dict.runner.timeUp} ${dict.common.retry}`
            : caught instanceof ApiError
              ? caught.message
              : dict.common.error,
        );
        setSubmitting(false);
        setConfirmOpen(false);
      }
    },
    [attemptId, dict, locale, router, saveAnswer, submitting],
  );

  useEffect(() => {
    if (!attempt) return;
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, [attempt]);

  useEffect(() => {
    if (expired && attempt?.status === "IN_PROGRESS") {
      void submit(true);
    }
  }, [expired, attempt?.status, submit]);

  useEffect(() => {
    function onOnline() {
      setOffline(false);
      void Promise.all([...dirtyRef.current].map((questionId) => saveAnswer(questionId)));
    }
    function onOffline() {
      setOffline(true);
    }
    function onVisibility() {
      if (!attempt?.integrityEnabled || attempt.status !== "IN_PROGRESS") return;
      void apiFetch(`/attempts/${attemptId}/events`, {
        method: "POST",
        body: JSON.stringify({
          type: document.visibilityState === "hidden" ? "tab_blur" : "tab_focus",
          occurredAt: new Date().toISOString(),
        }),
      }).catch(() => undefined);
    }
    function beforeUnload(event: BeforeUnloadEvent) {
      if (dirtyRef.current.size > 0 || saving > 0) {
        event.preventDefault();
        event.returnValue = "";
      }
    }

    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("beforeunload", beforeUnload);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("beforeunload", beforeUnload);
    };
  }, [attempt?.integrityEnabled, attempt?.status, attemptId, saveAnswer, saving]);

  useEffect(() => {
    return () => {
      for (const timer of timersRef.current.values()) clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    if (confirmOpen) confirmButtonRef.current?.focus();
  }, [confirmOpen]);

  useGSAP(
    () => {
      if (!question || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      gsap.fromTo(
        questionContentRef.current,
        { opacity: 0.35, y: 10 },
        {
          opacity: 1,
          y: 0,
          duration: 0.38,
          ease: "power2.out",
          clearProps: "opacity,transform",
        },
      );
    },
    { dependencies: [index, question?.attemptQuestionId] },
  );

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (confirmOpen || !attempt || !question) return;
      const target = event.target as HTMLElement | null;
      if (target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return;

      if (event.key === "ArrowLeft") {
        setIndex((current) => Math.max(0, current - 1));
      } else if (event.key === "ArrowRight") {
        setIndex((current) => Math.min(attempt.questions.length - 1, current + 1));
      } else if (/^[1-6]$/.test(event.key)) {
        const option = question.options[Number(event.key) - 1];
        if (option) {
          updateAnswer(question.attemptQuestionId, { selectedOptionId: option.id });
        }
      } else if (event.key.toLowerCase() === "m") {
        const current = answers[question.attemptQuestionId];
        updateAnswer(question.attemptQuestionId, {
          markedForReview: !(current?.markedForReview ?? false),
        });
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [answers, attempt, confirmOpen, question]);

  if (loadError) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <Alert tone="danger" title={loadError}>
          <Link href={`/${locale}/dashboard`} className="underline">
            {dict.common.backToDashboard}
          </Link>
        </Alert>
      </div>
    );
  }

  if (!attempt || !question) {
    return (
      <div className="grid min-h-[70vh] place-items-center">
        <div className="flex flex-col items-center gap-4">
          <LottiePlayer animationData={studyLoader} className="size-24 dark:brightness-150" loop />
          <p className="text-sm text-ink-muted" role="status">
            {dict.runner.loading}
          </p>
        </div>
      </div>
    );
  }

  const currentAnswer = answers[question.attemptQuestionId] ?? {
    selectedOptionId: null,
    responseText: null,
    recordingSeconds: null,
    markedForReview: false,
    revision: 0,
  };
  const isMock = attempt.mode === "MOCK";

  const palette = (
    <div>
      <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-8 lg:grid-cols-5">
        {attempt.questions.map((item, itemIndex) => {
          const answer = answers[item.attemptQuestionId];
          const answered =
            (answer?.selectedOptionId !== null && answer?.selectedOptionId !== undefined) ||
            Boolean(answer?.responseText?.trim()) ||
            (answer?.recordingSeconds !== null && answer?.recordingSeconds !== undefined);
          const marked = answer?.markedForReview ?? false;
          return (
            <button
              key={item.attemptQuestionId}
              type="button"
              onClick={() => {
                setIndex(itemIndex);
                setPaletteOpen(false);
              }}
              aria-label={`${itemIndex + 1}${answered ? `, ${dict.runner.answered}` : `, ${dict.runner.unanswered}`}${marked ? `, ${dict.runner.marked}` : ""}`}
              aria-current={itemIndex === index ? "step" : undefined}
              className={cn(
                "relative grid size-9 place-items-center rounded-xl border text-xs font-semibold transition-colors",
                answered
                  ? "border-brand-700 bg-brand-700 text-white"
                  : "border-line/70 bg-white/30 text-ink-muted hover:bg-white/55 dark:bg-white/5",
                itemIndex === index && "ring-2 ring-accent-500 ring-offset-2 ring-offset-surface",
              )}
            >
              {itemIndex + 1}
              {marked ? (
                <span className="absolute -right-0.5 -top-0.5 size-2 rounded-full bg-warning-500" />
              ) : null}
            </button>
          );
        })}
      </div>
      <div className="mt-4 space-y-1.5 text-xs text-ink-muted">
        <p className="flex items-center gap-2">
          <span className="size-2.5 rounded-full bg-brand-700" /> {dict.runner.answered} ({counts.answered})
        </p>
        <p className="flex items-center gap-2">
          <span className="size-2.5 rounded-full border border-line/70 bg-white/40 dark:bg-white/10" />{" "}
          {dict.runner.unanswered} ({counts.unanswered})
        </p>
        <p className="flex items-center gap-2">
          <span className="size-2.5 rounded-full bg-warning-500" /> {dict.runner.marked} ({counts.marked})
        </p>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-dvh flex-col px-3 pb-8 pt-3 sm:px-4">
      <header className="sticky top-0 z-30">
        <div className="glass-panel-strong mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 rounded-[1.6rem] px-4 py-3 sm:px-5">
          <div className="flex items-center gap-3">
            <Link
              href={`/${locale}/dashboard`}
              className="grid size-9 place-items-center rounded-full bg-brand-800 font-display text-base text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.16)]"
              aria-label="Prashnex"
            >
              P
            </Link>
            <div>
              <p className="text-sm font-semibold text-ink">
                {attempt.template?.name ?? (isMock ? dict.runner.mockMode : dict.runner.practiceMode)}
              </p>
              <p className="text-xs text-ink-muted">
                {t(dict.runner.questionOf, { current: index + 1, total: counts.total })}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="rounded-full border border-line/60 bg-white/30 px-3.5 py-1.5 text-right dark:bg-white/5">
              <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-ink-muted">
                {remaining === null ? dict.runner.untimed : dict.runner.timeLeft}
              </p>
              {remaining !== null ? (
                <p
                  role="timer"
                  aria-label={`${dict.runner.timeLeft} ${formatDuration(remaining)}`}
                  className={cn(
                    "font-display text-xl leading-none tabular-nums",
                    remaining < 60 ? "text-danger-700" : "text-ink",
                  )}
                >
                  {formatDuration(remaining)}
                </p>
              ) : null}
            </div>
            <div aria-live="polite" className="hidden text-xs text-ink-muted sm:block">
              {saving > 0
                ? dict.runner.saving
                : saveError
                  ? dict.runner.saveError
                  : dict.runner.saved}
            </div>
            <Button onClick={() => setConfirmOpen(true)} disabled={submitting}>
              {dict.runner.submit}
            </Button>
          </div>
        </div>
        {offline || saveError ? (
          <div className="mx-auto mt-1.5 max-w-6xl rounded-full border border-warning-700/20 bg-warning-50/90 px-4 py-2 text-center text-xs text-warning-700 backdrop-blur-md dark:bg-warning-700/15 dark:text-warning-50">
            {offline ? dict.runner.offline : dict.runner.saveError}
          </div>
        ) : null}
      </header>

      <div className="mx-auto flex w-full max-w-6xl flex-1 gap-5 py-4 sm:py-5">
        <div className="min-w-0 flex-1">
          {attempt.integrityEnabled ? (
            <p className="mb-4 rounded-2xl border border-line/60 bg-white/30 px-4 py-2.5 text-xs leading-5 text-ink-muted dark:bg-white/5">
              {dict.runner.integrityNotice}
            </p>
          ) : null}

          <article className="glass-panel rounded-[2rem] p-5 sm:p-8">
            <div ref={questionContentRef}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Badge tone="neutral">
                {question.topic.name} · {question.difficulty.toLowerCase()}
              </Badge>
              {currentAnswer.markedForReview ? (
                <Badge tone="warning">{dict.runner.marked}</Badge>
              ) : null}
            </div>

            <h1 className="mt-5 font-sans text-xl font-medium leading-9 tracking-[-0.01em] text-ink sm:text-2xl sm:leading-10" lang={question.language}>
              {question.stem}
            </h1>

            {question.assets.length > 0 ? (
              <div className="mt-4 space-y-3">
                {question.assets.map((asset) =>
                  asset.url ? (
                    <figure key={asset.id}>
                      {/* Signed Supabase URL; the browser never receives storage credentials. */}
                      <img
                        src={asset.url}
                        alt={asset.altText}
                        width={asset.width ?? undefined}
                        height={asset.height ?? undefined}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="max-h-80 w-auto max-w-full rounded-2xl border border-line/60 bg-white/40 object-contain dark:bg-white/5"
                      />
                    </figure>
                  ) : null,
                )}
              </div>
            ) : null}

            {question.kind === "SPEAKING" ? (
              <SpeakingTask
                key={question.attemptQuestionId}
                question={question}
                dict={dict}
                value={{
                  responseText: currentAnswer.responseText,
                  recordingSeconds: currentAnswer.recordingSeconds,
                }}
                onChange={(update) => updateAnswer(question.attemptQuestionId, update)}
              />
            ) : question.kind === "WRITING" ? (
              <WritingTask
                key={question.attemptQuestionId}
                question={question}
                dict={dict}
                value={{
                  responseText: currentAnswer.responseText,
                  recordingSeconds: currentAnswer.recordingSeconds,
                }}
                onChange={(update) => updateAnswer(question.attemptQuestionId, update)}
              />
            ) : (
            <div
              role="radiogroup"
              aria-label={t(dict.runner.questionOf, { current: index + 1, total: counts.total })}
              className="mt-6 space-y-2.5"
            >
              {question.options.map((option, optionIndex) => {
                const selected = currentAnswer.selectedOptionId === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() =>
                      updateAnswer(question.attemptQuestionId, { selectedOptionId: option.id })
                    }
                    className={cn(
                      "flex w-full items-start gap-3 rounded-2xl border px-4 py-4 text-left transition-all duration-200",
                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600",
                      selected
                        ? "border-brand-700 bg-brand-700 text-white shadow-[0_14px_34px_-20px_rgb(18_36_28/0.95)]"
                        : "border-white/55 bg-white/25 text-ink hover:border-brand-500/40 hover:bg-white/55 dark:border-white/10 dark:bg-white/5 dark:hover:bg-white/10",
                    )}
                  >
                    <span
                      className={cn(
                        "mt-0.5 grid size-6 shrink-0 place-items-center rounded-full border text-xs font-semibold",
                        selected
                          ? "border-white/30 bg-white/15 text-white"
                          : "border-line/70 bg-white/30 text-ink-muted dark:bg-white/5",
                      )}
                      aria-hidden="true"
                    >
                      {String.fromCharCode(65 + optionIndex)}
                    </span>
                    <span className="text-sm leading-6">{option.text}</span>
                  </button>
                );
              })}
            </div>
            )}

            {question.kind === "MCQ" ? (
              <p className="mt-3 text-xs text-ink-muted">{dict.runner.keyboardHint}</p>
            ) : null}

            <div className="mt-6 rounded-2xl border border-line/50 bg-white/25 px-4 py-3 dark:border-white/10 dark:bg-white/5">
              <SavedQuestionActions
                key={question.attemptQuestionId}
                questionId={question.questionId}
                initialBookmarked={question.bookmarked}
                initialNote={question.note}
                labels={dict.saved}
              />
            </div>

            <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-line/55 pt-5">
              <Button
                variant="ghost"
                onClick={() => setIndex((current) => Math.max(0, current - 1))}
                disabled={index === 0}
              >
                ← {dict.runner.previous}
              </Button>
              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() =>
                    updateAnswer(question.attemptQuestionId, {
                      markedForReview: !currentAnswer.markedForReview,
                    })
                  }
                >
                  {currentAnswer.markedForReview ? dict.runner.unmark : dict.runner.mark}
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  className="lg:hidden"
                  onClick={() => setPaletteOpen(true)}
                >
                  {dict.runner.palette}
                </Button>
                <Button
                  onClick={() =>
                    setIndex((current) => Math.min(counts.total - 1, current + 1))
                  }
                  disabled={index === counts.total - 1}
                >
                  {dict.runner.next} →
                </Button>
              </div>
            </div>
            </div>
          </article>

        </div>

        <aside className="hidden w-60 shrink-0 lg:block">
          <div className="glass-panel sticky top-28 rounded-3xl p-5">
            <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-ink-muted">
              {dict.runner.palette}
            </h2>
            {palette}
          </div>
        </aside>
      </div>

      {paletteOpen ? (
        <div className="fixed inset-0 z-40 lg:hidden" role="presentation">
          <button
            type="button"
            aria-label={dict.runner.closePalette}
            className="absolute inset-0 bg-brand-950/35 backdrop-blur-sm"
            onClick={() => setPaletteOpen(false)}
          />
          <div className="glass-panel-strong absolute inset-x-0 bottom-0 rounded-t-[2rem] p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-ink">{dict.runner.palette}</h2>
              <Button variant="ghost" size="sm" onClick={() => setPaletteOpen(false)}>
                {dict.common.close}
              </Button>
            </div>
            {palette}
          </div>
        </div>
      ) : null}

      {confirmOpen ? (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-brand-950/40 p-4 backdrop-blur-sm"
          onKeyDown={(event) => {
            if (event.key === "Escape") setConfirmOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="submit-title"
            className="glass-panel-strong w-full max-w-md rounded-3xl p-7"
          >
            <h2 id="submit-title" className="text-lg font-semibold text-ink">
              {dict.runner.submitTitle}
            </h2>
            <p className="mt-2 text-sm leading-6 text-ink-muted">{dict.runner.submitBody}</p>
            <ul className="mt-4 space-y-1.5 rounded-2xl bg-white/30 p-4 text-sm dark:bg-white/5">
              <li>{t(dict.runner.answeredCount, { count: counts.answered })}</li>
              <li>{t(dict.runner.unansweredCount, { count: counts.unanswered })}</li>
              <li>{t(dict.runner.markedCount, { count: counts.marked })}</li>
            </ul>
            {submitError ? (
              <div className="mt-3">
                <Alert tone="danger" title={submitError} />
              </div>
            ) : null}
            <div className="mt-5 flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setConfirmOpen(false)} disabled={submitting}>
                {dict.common.cancel}
              </Button>
              <Button ref={confirmButtonRef} onClick={() => void submit(false)} disabled={submitting}>
                {submitting ? dict.runner.submitting : dict.runner.confirmSubmit}
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {submitting ? (
        <div className="fixed inset-0 z-40 grid place-items-center bg-page/55 backdrop-blur-md">
          <p className="text-sm font-medium text-ink" role="status">
            {dict.runner.submitting}
          </p>
        </div>
      ) : null}
    </div>
  );
}
