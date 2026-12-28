"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { cn } from "@prashnex/ui";
import type { StudyGuide } from "@/lib/study-guides/types";

export interface StudyTopicItem {
  slug: string;
  id: string | null;
  name: string;
  subjectSlug: string;
  subjectName: string;
  sectionName: string | null;
  questionCount: number;
  guide: StudyGuide;
}

export interface StudySubjectGroup {
  slug: string;
  name: string;
  topics: StudyTopicItem[];
}

export interface TopicStudyLabels {
  title: string;
  body: string;
  topicsCount: string;
  search: string;
  searchNone: string;
  overview: string;
  keyPoints: string;
  tip: string;
  practice: string;
  questionsCount: string;
  noQuestions: string;
  previous: string;
  next: string;
  topicOf: string;
}

/**
 * Study area for one exam. The topic list is on the left and the selected topic
 * guide opens on the right. Every topic panel stays in the page so search engines
 * can read the full study material.
 */
export function TopicStudy({
  subjects,
  labels,
  locale,
  examSlug,
  initialSlug,
}: {
  subjects: StudySubjectGroup[];
  labels: TopicStudyLabels;
  locale: string;
  examSlug: string;
  initialSlug?: string;
}) {
  const allTopics = useMemo(() => subjects.flatMap((subject) => subject.topics), [subjects]);
  const total = allTopics.length;
  const [active, setActive] = useState(() => {
    const wanted = initialSlug
      ? allTopics.find((topic) => topic.slug === initialSlug)
      : undefined;
    return (wanted ?? allTopics[0])?.slug ?? "";
  });
  const [query, setQuery] = useState("");

  const normalized = query.trim().toLowerCase();
  const filteredGroups = useMemo(() => {
    if (!normalized) return subjects;
    return subjects
      .map((subject) => ({
        ...subject,
        topics: subject.topics.filter(
          (topic) =>
            topic.name.toLowerCase().includes(normalized) ||
            subject.name.toLowerCase().includes(normalized),
        ),
      }))
      .filter((subject) => subject.topics.length > 0);
  }, [subjects, normalized]);

  function select(slug: string, scroll: "mobile" | "always" | "none" = "none") {
    setActive(slug);
    const url = new URL(window.location.href);
    url.searchParams.set("study", slug);
    window.history.replaceState(null, "", url);
    if (scroll === "none") return;
    window.requestAnimationFrame(() => {
      const isSmall = window.matchMedia("(max-width: 1023px)").matches;
      if (scroll === "mobile" && !isSmall) return;
      document
        .getElementById(`study-topic-${slug}`)
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[300px_minmax(0,1fr)] lg:items-start">
      <aside className="lg:sticky lg:top-[calc(var(--site-header-offset,4.1rem)+4.5rem)]">
        <div className="rounded-xl border border-line bg-surface p-4">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="font-display text-xl tracking-[-0.02em] text-ink">{labels.title}</h2>
            <span className="shrink-0 text-[11px] text-ink-muted">
              {labels.topicsCount.replace("{count}", String(total))}
            </span>
          </div>
          <p className="mt-1 text-xs leading-5 text-ink-muted">{labels.body}</p>

          <label className="mt-4 block">
            <span className="sr-only">{labels.search}</span>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={labels.search}
              className="h-9 w-full rounded-md border border-line bg-page/55 px-3 text-xs text-ink outline-none placeholder:text-ink-muted focus:border-brand-600 focus:ring-2 focus:ring-brand-600/20"
            />
          </label>

          <div className="mt-3 max-h-72 space-y-4 overflow-y-auto pr-1 lg:max-h-[min(62vh,620px)]">
            {filteredGroups.length === 0 ? (
              <p className="rounded-md border border-dashed border-line px-3 py-4 text-xs leading-5 text-ink-muted">
                {labels.searchNone}
              </p>
            ) : (
              filteredGroups.map((subject) => (
                <div key={subject.slug}>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-muted">
                    {subject.name}
                  </p>
                  <ul className="mt-1.5 space-y-0.5">
                    {subject.topics.map((topic) => {
                      const isActive = topic.slug === active;
                      return (
                        <li key={topic.slug}>
                          <button
                            type="button"
                            onClick={() => select(topic.slug, "mobile")}
                            aria-pressed={isActive}
                            className={cn(
                              "flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-left text-xs leading-5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600",
                              isActive
                                ? "bg-brand-800 font-semibold text-white"
                                : "text-ink hover:bg-surface-muted",
                            )}
                          >
                            <span className="min-w-0">{topic.name}</span>
                            {isActive ? (
                              <span aria-hidden="true" className="shrink-0">
                                →
                              </span>
                            ) : null}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))
            )}
          </div>
        </div>
      </aside>

      <div className="min-w-0">
        {allTopics.map((topic, index) => {
          const isActive = topic.slug === active;
          const previous = index > 0 ? allTopics[index - 1] : null;
          const next = index < allTopics.length - 1 ? allTopics[index + 1] : null;
          return (
            <article
              key={topic.slug}
              id={`study-topic-${topic.slug}`}
              hidden={!isActive}
              className="scroll-mt-[calc(var(--site-header-offset,4.1rem)+4.8rem)] rounded-xl border border-line bg-surface p-5 sm:p-7"
            >
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-ink-muted">
                {topic.subjectName}
                {topic.sectionName && topic.sectionName !== topic.subjectName
                  ? ` · ${topic.sectionName}`
                  : ""}
              </p>
              <div className="mt-2 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <h3 className="font-display text-2xl leading-tight tracking-[-0.02em] text-ink sm:text-[28px]">
                  {topic.name}
                </h3>
                <span className="text-[11px] tabular-nums text-ink-muted">
                  {labels.topicOf
                    .replace("{current}", String(index + 1))
                    .replace("{total}", String(total))}
                </span>
              </div>

              <p className="mt-5 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-ink-muted">
                {labels.overview}
              </p>
              <p className="mt-1.5 text-sm leading-7 text-ink">{topic.guide.summary}</p>

              <div className="mt-5 rounded-lg border border-line bg-page/45 p-4 sm:p-5">
                <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-ink-muted">
                  {labels.keyPoints}
                </p>
                <ul className="mt-3 space-y-2.5">
                  {topic.guide.keyPoints.map((point, pointIndex) => (
                    <li key={pointIndex} className="flex gap-2.5 text-sm leading-6 text-ink">
                      <svg
                        viewBox="0 0 20 20"
                        className="mt-1 size-4 shrink-0 text-brand-700 dark:text-brand-300"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="m5 10.5 3.2 3.2L15 6.8" />
                      </svg>
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-4 rounded-lg border border-brand-200/70 bg-brand-50/70 p-4 sm:p-5 dark:border-brand-800 dark:bg-brand-950/40">
                <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-brand-800 dark:text-brand-200">
                  {labels.tip}
                </p>
                <p className="mt-1.5 text-sm leading-6 text-ink">{topic.guide.tip}</p>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                {topic.questionCount > 0 && topic.id ? (
                  <Link
                    href={`/${locale}/practice?exam=${examSlug}&mode=topic&topic=${topic.id}`}
                    className="inline-flex h-10 items-center gap-1.5 rounded-md border border-brand-800 bg-brand-800 px-4 text-xs font-semibold text-white transition-colors hover:border-brand-700 hover:bg-brand-700"
                  >
                    {labels.practice}
                    <span className="rounded-full bg-white/15 px-1.5 py-0.5 text-[10px] font-semibold leading-none tabular-nums">
                      {labels.questionsCount.replace("{count}", String(topic.questionCount))}
                    </span>
                    <span aria-hidden="true">→</span>
                  </Link>
                ) : (
                  <span className="text-xs leading-5 text-ink-muted">{labels.noQuestions}</span>
                )}
              </div>

              <div className="mt-5 flex items-center justify-between gap-3 border-t border-line/70 pt-4">
                <button
                  type="button"
                  disabled={!previous}
                  onClick={() => previous && select(previous.slug, "always")}
                  className="inline-flex h-9 items-center gap-1.5 rounded-md border border-line bg-page/50 px-3 text-xs font-semibold text-ink transition-colors hover:border-brand-600/50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <span aria-hidden="true">←</span>
                  {labels.previous}
                </button>
                <button
                  type="button"
                  disabled={!next}
                  onClick={() => next && select(next.slug, "always")}
                  className="inline-flex h-9 items-center gap-1.5 rounded-md border border-line bg-page/50 px-3 text-xs font-semibold text-ink transition-colors hover:border-brand-600/50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {labels.next}
                  <span aria-hidden="true">→</span>
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
