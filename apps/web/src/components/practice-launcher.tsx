"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Alert, Badge, Button, Card, Label } from "@prashnex/ui";
import { cn } from "@prashnex/ui";
import { LottiePlayer } from "@/components/motion/lottie-player";
import studyLoader from "@/components/motion/animations/study-loader.json";
import { ApiError, apiFetch } from "@/lib/client";
import Link from "next/link";
import type { Dictionary, Locale } from "@/i18n";
import type { ExamDetailDto, ExamSummaryDto, MeDto } from "@/lib/types";
import { mockTestsComingSoon } from "@/lib/study-notes";

type Mode = "quick" | "topic" | "mock" | "diagnostic" | "mistakes";

interface StartedAttempt {
  id: string;
}

export function PracticeLauncher({ dict, locale }: { dict: Dictionary; locale: Locale }) {
  const router = useRouter();
  const params = useSearchParams();

  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [exams, setExams] = useState<ExamSummaryDto[]>([]);
  const [me, setMe] = useState<MeDto | null>(null);
  const [examSlug, setExamSlug] = useState<string>("");
  const [detail, setDetail] = useState<ExamDetailDto | null>(null);
  const [mode, setMode] = useState<Mode>("quick");
  const [count, setCount] = useState(10);
  const [topicId, setTopicId] = useState<string>("");
  const [templateSlug, setTemplateSlug] = useState<string>("");
  const [integrityAck, setIntegrityAck] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [meData, catalog] = await Promise.all([
          apiFetch<MeDto>("/users/me"),
          apiFetch<{ exams: ExamSummaryDto[] }>("/exams"),
        ]);
        if (!active) return;
        if (!meData.onboardingCompleted) {
          router.replace(`/${locale}/onboarding`);
          return;
        }
        setMe(meData);
        setExams(catalog.exams);
        const requestedExam = params.get("exam");
        const initialExam =
          catalog.exams.find((exam) => exam.slug === requestedExam)?.slug ??
          meData.exams[0]?.slug ??
          catalog.exams[0]?.slug ??
          "";
        setExamSlug(initialExam);
        const requestedMode = params.get("mode");
        if (
          requestedMode &&
          ["quick", "topic", "mock", "diagnostic", "mistakes"].includes(requestedMode)
        ) {
          setMode(requestedMode as Mode);
        }
        setLoading(false);
      } catch (caught) {
        if (caught instanceof ApiError && caught.status === 401) {
          const returnTo = `/${locale}/practice`;
          router.replace(`/${locale}/sign-in?returnTo=${encodeURIComponent(returnTo)}`);
          return;
        }
        if (active) {
          setError(dict.common.error);
          setLoading(false);
        }
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!examSlug) return;
    let active = true;
    async function loadDetail() {
      try {
        const data = await apiFetch<ExamDetailDto>(`/exams/${examSlug}`);
        if (!active) return;
        setDetail(data);
        const requestedTopic = params.get("topic");
        const topicExists = data.subjects
          .flatMap((subject) => subject.sections.flatMap((section) => section.topics))
          .some((topic) => topic.id === requestedTopic);
        setTopicId(topicExists && requestedTopic ? requestedTopic : "");
        const requestedTemplate = params.get("template");
        const template = data.templates.find((item) => item.slug === requestedTemplate);
        setTemplateSlug(template?.slug ?? data.templates[0]?.slug ?? "");
      } catch {
        if (active) setDetail(null);
      }
    }
    void loadDetail();
    return () => {
      active = false;
    };
  }, [examSlug]);

  const selectedTemplate = useMemo(
    () => detail?.templates.find((template) => template.slug === templateSlug) ?? null,
    [detail, templateSlug],
  );

  const topics = useMemo(
    () =>
      detail?.subjects.flatMap((subject) =>
        subject.sections.flatMap((section) =>
          section.topics.map((topic) => ({
            ...topic,
            sectionName: section.name,
            subjectName: subject.name,
          })),
        ),
      ) ?? [],
    [detail],
  );

  const counts = mode === "diagnostic" || mode === "mistakes" ? [10] : [5, 10, 20];
  const mocksComingSoon = mockTestsComingSoon(examSlug);
  const mockComingSoon = mocksComingSoon && mode === "mock";

  async function start() {
    setError(null);
    if (mode === "topic" && !topicId) {
      setError("Choose a topic to practise.");
      return;
    }
    if (mode === "mock" && mocksComingSoon) {
      setError(dict.exams.mockComingSoonBody);
      return;
    }
    if (mode === "mock" && !selectedTemplate) {
      setError("Choose a mock test.");
      return;
    }
    if (mode === "mock" && selectedTemplate?.proctoringSignals && !integrityAck) {
      setError(dict.exams.integrityNote);
      return;
    }

    const body: Record<string, unknown> = { mode: mode.toUpperCase(), count };
    if (mode === "mock") {
      body.templateSlug = selectedTemplate?.slug;
      body.examSlug = examSlug;
    } else if (mode === "topic") {
      body.topicId = topicId;
      body.examSlug = examSlug;
    } else if (mode === "mistakes") {
      body.mode = "MISTAKE_REVIEW";
    } else {
      body.examSlug = examSlug;
    }

    setStarting(true);
    try {
      const attempt = await apiFetch<StartedAttempt>("/attempts", {
        method: "POST",
        body: JSON.stringify(body),
      });
      router.push(`/${locale}/practice/session/${attempt.id}`);
    } catch (caught) {
      if (caught instanceof ApiError && caught.status === 401) {
        router.push(`/${locale}/sign-in?returnTo=/${locale}/practice`);
        return;
      }
      setError(caught instanceof ApiError ? caught.message : dict.common.error);
    } finally {
      setStarting(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4">
        <LottiePlayer animationData={studyLoader} className="size-24 dark:brightness-150" loop />
        <p className="text-sm text-ink-muted" role="status">
          {dict.common.loading}
        </p>
      </div>
    );
  }

  const modes: Array<{ id: Mode; label: string }> = [
    { id: "quick", label: "Quick practice" },
    { id: "topic", label: "Topic practice" },
    { id: "mock", label: "Mock test" },
    { id: "diagnostic", label: "Diagnostic" },
    { id: "mistakes", label: "Mistake review" },
  ];

  return (
    <div className="grid gap-5 lg:grid-cols-[1.4fr_0.6fr]">
      <Card className="p-6 sm:p-9">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-4xl leading-none tracking-[-0.035em] text-ink sm:text-5xl">
              {dict.common.startPractice}
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-ink-muted">
              {me?.displayName ? `${dict.dashboard.greeting.replace("{name}", me.displayName)} · ` : ""}
              {dict.exams.subtitle}
            </p>
          </div>
          <Badge tone="brand">{dict.common.free}</Badge>
        </div>

        <div className="mt-6">
          <Label htmlFor="exam-select">{dict.nav.exams}</Label>
          <select
            id="exam-select"
            value={examSlug}
            onChange={(event) => setExamSlug(event.target.value)}
            className="h-11 w-full rounded-xl border border-line/80 bg-white/55 px-4 text-sm text-ink backdrop-blur-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600/30 dark:bg-white/5"
          >
            {exams.map((exam) => (
              <option key={exam.slug} value={exam.slug}>
                {locale === "ne" && exam.nameNe ? exam.nameNe : exam.name}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-6">
          <span className="mb-2 block text-sm font-medium text-ink">{dict.nav.practice}</span>
          <div className="flex flex-wrap gap-2">
            {modes.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setMode(item.id);
                  setError(null);
                }}
                aria-pressed={mode === item.id}
                className={cn(
                  "rounded-full border px-4 py-2.5 text-xs font-semibold transition-all",
                  mode === item.id
                    ? "border-brand-700 bg-brand-700 text-white shadow-[0_10px_22px_-14px_rgb(18_36_28/0.9)]"
                    : "border-line/70 bg-white/30 text-ink-muted hover:border-brand-400/60 hover:bg-white/55 hover:text-ink dark:bg-white/5 dark:hover:bg-white/10",
                )}
              >
                {item.id === "mock" && mocksComingSoon
                  ? `${item.label} · ${dict.exams.mockComingSoon}`
                  : item.label}
              </button>
            ))}
          </div>
        </div>

        {mode === "topic" ? (
          <div className="mt-6">
            <Label htmlFor="topic-select">{dict.common.topics}</Label>
            <select
              id="topic-select"
              value={topicId}
              onChange={(event) => setTopicId(event.target.value)}
              className="h-11 w-full rounded-xl border border-line/80 bg-white/55 px-4 text-sm text-ink backdrop-blur-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600/30 dark:bg-white/5"
            >
              <option value="">—</option>
              {topics.map((topic) => (
                <option key={topic.id} value={topic.id} disabled={topic.questionCount === 0}>
                  {topic.subjectName} · {topic.name} ({topic.questionCount})
                </option>
              ))}
            </select>
          </div>
        ) : null}

        {mode === "mock" && mocksComingSoon ? (
          <div className="mt-6 space-y-3">
            <Label>{dict.exams.mockTests}</Label>
            <div className="rounded-2xl border border-dashed border-accent-600/35 bg-accent-50/40 p-4 dark:bg-accent-900/10">
              <Badge tone="accent">{dict.exams.mockComingSoon}</Badge>
              <p className="mt-2 text-sm font-semibold text-ink">{dict.exams.mockComingSoonTitle}</p>
              <p className="mt-1 text-xs leading-5 text-ink-muted">{dict.exams.mockComingSoonBody}</p>
              <Link
                href={`/${locale}/exams/${examSlug}#notes`}
                className="mt-3 inline-flex text-xs font-semibold text-accent-800 hover:text-accent-900 dark:text-accent-200"
              >
                {dict.exams.studyNotes} →
              </Link>
            </div>
          </div>
        ) : mode === "mock" ? (
          <div className="mt-6 space-y-3">
            <Label htmlFor="template-select">{dict.exams.mockTests}</Label>
            {detail?.templates.length ? (
              <>
                <select
                  id="template-select"
                  value={templateSlug}
                  onChange={(event) => {
                    setTemplateSlug(event.target.value);
                    setIntegrityAck(false);
                  }}
                  className="h-11 w-full rounded-xl border border-line/80 bg-white/55 px-4 text-sm text-ink backdrop-blur-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600/30 dark:bg-white/5"
                >
                  {detail.templates.map((template) => (
                    <option key={template.slug} value={template.slug}>
                      {template.name} · {template.questionCount} Q · {template.durationMinutes} min
                    </option>
                  ))}
                </select>
                {selectedTemplate ? (
                  <div className="rounded-2xl border border-line/60 bg-white/30 p-4 text-sm text-ink-muted dark:bg-white/5">
                    <p className="font-medium text-ink">{selectedTemplate.name}</p>
                    <p className="mt-1">
                      {selectedTemplate.questionCount} {dict.common.questions} ·{" "}
                      {selectedTemplate.durationMinutes} {dict.common.minutes}
                    </p>
                    {selectedTemplate.proctoringSignals ? (
                      <label className="mt-3 flex items-start gap-2 text-xs leading-5">
                        <input
                          type="checkbox"
                          checked={integrityAck}
                          onChange={(event) => setIntegrityAck(event.target.checked)}
                          className="mt-0.5 size-4 rounded border-line text-brand-600 focus-visible:ring-brand-500"
                        />
                        <span>{dict.exams.integrityNote}</span>
                      </label>
                    ) : null}
                  </div>
                ) : null}
              </>
            ) : (
              <p className="text-sm text-ink-muted">{dict.exams.noTemplates}</p>
            )}
          </div>
        ) : null}

        {mode !== "mock" && mode !== "diagnostic" && mode !== "mistakes" ? (
          <fieldset className="mt-6">
            <legend className="mb-2 text-sm font-medium text-ink">{dict.common.questions}</legend>
            <div className="flex gap-2">
              {counts.map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setCount(value)}
                  aria-pressed={count === value}
                  className={cn(
                    "h-10 min-w-14 rounded-full border px-4 text-sm font-semibold transition-colors",
                    count === value
                      ? "border-brand-700 bg-brand-700 text-white"
                      : "border-line/70 text-ink-muted hover:border-brand-400/60 hover:bg-white/40",
                  )}
                >
                  {value}
                </button>
              ))}
            </div>
          </fieldset>
        ) : null}

        {error ? (
          <div className="mt-5">
            <Alert tone="warning" title={error} />
          </div>
        ) : null}

        <div className="mt-7 flex flex-wrap items-center gap-3">
          <Button
            onClick={start}
            disabled={
              starting ||
              (mode === "mock" && !selectedTemplate) ||
              mockComingSoon
            }
          >
            {mockComingSoon
              ? dict.exams.mockComingSoon
              : starting
                ? dict.common.loading
                : dict.common.startPractice}
          </Button>
          <span className="text-xs text-ink-muted">
            {mode === "mock"
              ? mockComingSoon
                ? dict.exams.mockComingSoonTitle
                : dict.exams.integrityNote
              : dict.runner.keyboardHint}
          </span>
        </div>
      </Card>

      <Card className="h-fit p-6">
        <h2 className="font-display text-xl text-ink">{dict.landing.howTitle}</h2>
        <ol className="mt-3 space-y-3 text-sm text-ink-muted">
          <li className="flex gap-2">
            <span className="font-semibold text-brand-700">1.</span>
            {dict.landing.how1Body}
          </li>
          <li className="flex gap-2">
            <span className="font-semibold text-brand-700">2.</span>
            {dict.landing.how2Body}
          </li>
          <li className="flex gap-2">
            <span className="font-semibold text-brand-700">3.</span>
            {dict.landing.how3Body}
          </li>
        </ol>
        <div className="mt-5 border-t border-line pt-4 text-xs leading-5 text-ink-muted">
          {dict.dashboard.readinessCaveat}
        </div>
      </Card>
    </div>
  );
}
