"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Alert, Badge, Button, Card, Progress } from "@prashnex/ui";
import { cn } from "@prashnex/ui";
import { apiFetch } from "@/lib/client";
import { t, type Dictionary, type Locale } from "@/i18n";
import type { VocabExamDto, VocabWordDto } from "@/lib/types";
import { sortByExamOrder } from "@/lib/study-notes";

interface VocabResponse {
  exams: VocabExamDto[];
}

interface WordsResponse {
  exam: { slug: string; name: string; nameNe: string | null };
  words: VocabWordDto[];
}

const storageKey = (slug: string) => `prashnex:vocab:${slug}`;

function readKnown(slug: string): string[] {
  try {
    const raw = window.localStorage.getItem(storageKey(slug));
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(parsed) ? parsed.filter((value): value is string => typeof value === "string") : [];
  } catch {
    return [];
  }
}

export function VocabView({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const router = useRouter();
  const params = useSearchParams();
  const requested = params.get("exam");

  const [exams, setExams] = useState<VocabExamDto[]>([]);
  const [slug, setSlug] = useState<string>(requested ?? "");
  const [words, setWords] = useState<VocabWordDto[]>([]);
  const [known, setKnown] = useState<Set<string>>(new Set());
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [mode, setMode] = useState<"cards" | "list">("cards");
  const [order, setOrder] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function loadExams() {
      try {
        const data = await apiFetch<VocabResponse>("/vocab");
        if (!active) return;
        setExams(sortByExamOrder(data.exams));
        const nextSlug =
          data.exams.find((exam) => exam.slug === requested)?.slug ?? data.exams[0]?.slug ?? "";
        setSlug((current) => current || nextSlug);
        if (!nextSlug) setLoading(false);
      } catch {
        if (active) {
          setError(dict.common.error);
          setLoading(false);
        }
      }
    }
    void loadExams();
    return () => {
      active = false;
    };
  }, [dict.common.error, requested]);

  useEffect(() => {
    if (!slug) return;
    let active = true;
    setLoading(true);
    setError(null);
    setIndex(0);
    setRevealed(false);
    setKnown(new Set(readKnown(slug)));
    async function loadWords() {
      try {
        const data = await apiFetch<WordsResponse>(`/vocab/${slug}`);
        if (!active) return;
        setWords(data.words);
        setOrder(data.words.map((word) => word.id));
        setLoading(false);
      } catch {
        if (active) {
          setError(dict.common.error);
          setLoading(false);
        }
      }
    }
    void loadWords();
    return () => {
      active = false;
    };
  }, [slug, dict.common.error]);

  const orderedWords = useMemo(
    () => order.map((id) => words.find((word) => word.id === id)).filter((word): word is VocabWordDto => Boolean(word)),
    [order, words],
  );
  const current = orderedWords[index];
  const mastered = words.filter((word) => known.has(word.id)).length;
  const percentage = words.length > 0 ? Math.round((mastered / words.length) * 100) : 0;

  function persist(next: Set<string>) {
    setKnown(new Set(next));
    try {
      window.localStorage.setItem(storageKey(slug), JSON.stringify([...next]));
    } catch {
      // Private mode: progress stays for this session only.
    }
  }

  function markKnown(id: string) {
    const next = new Set(known);
    next.add(id);
    persist(next);
    advance();
  }

  function markReview(id: string) {
    const next = new Set(known);
    next.delete(id);
    persist(next);
    advance();
  }

  function advance() {
    setRevealed(false);
    setIndex((currentIndex) =>
      orderedWords.length === 0 ? 0 : (currentIndex + 1) % orderedWords.length,
    );
  }

  function shuffle() {
    setOrder((currentOrder) => {
      const next = [...currentOrder];
      for (let i = next.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [next[i], next[j]] = [next[j], next[i]];
      }
      return next;
    });
    setIndex(0);
    setRevealed(false);
  }

  function selectExam(nextSlug: string) {
    setSlug(nextSlug);
    router.replace(`/${locale}/vocab?exam=${nextSlug}`, { scroll: false });
  }

  return (
    <div className="page-container py-10 sm:py-14">
      <header className="max-w-2xl">
        <p className="eyebrow">{dict.nav.exams}</p>
        <h1 className="mt-3 text-4xl leading-[1.05] tracking-[-0.04em] text-ink sm:text-5xl">
          {dict.vocab.title}
        </h1>
        <p className="mt-3 text-sm leading-6 text-ink-muted">{dict.vocab.subtitle}</p>
      </header>

      <div className="mt-6 flex flex-wrap gap-2" role="tablist" aria-label={dict.vocab.exam}>
        {exams.map((exam) => (
          <button
            key={exam.slug}
            type="button"
            role="tab"
            aria-selected={exam.slug === slug}
            onClick={() => selectExam(exam.slug)}
            className={cn(
              "rounded-full border px-4 py-2 text-xs font-semibold transition-colors",
              exam.slug === slug
                ? "border-brand-700 bg-brand-700 text-white"
                : "border-line/70 bg-white/40 text-ink-muted hover:bg-white/70 dark:bg-white/5 dark:hover:bg-white/10",
            )}
          >
            {exam.name} · {exam.wordCount}
          </button>
        ))}
      </div>

      {error ? (
        <div className="mt-5">
          <Alert tone="danger" title={error} />
        </div>
      ) : null}

      {loading ? (
        <p className="mt-8 text-sm text-ink-muted" role="status">
          {dict.vocab.loading}
        </p>
      ) : words.length === 0 ? (
        <Card className="mt-6 p-6 text-sm text-ink-muted">{dict.vocab.noWords}</Card>
      ) : (
        <div className="mt-6 grid gap-5 lg:grid-cols-[1.4fr_0.6fr]">
          <div>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex gap-1.5">
                {(["cards", "list"] as const).map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setMode(option)}
                    aria-pressed={mode === option}
                    className={cn(
                      "rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors",
                      mode === option
                        ? "bg-brand-800 text-white"
                        : "text-ink-muted hover:bg-white/50 dark:hover:bg-white/10",
                    )}
                  >
                    {option === "cards" ? dict.vocab.cardsMode : dict.vocab.allWords}
                  </button>
                ))}
              </div>
              <div className="flex gap-1.5">
                <Button type="button" size="sm" variant="ghost" onClick={shuffle}>
                  {dict.vocab.shuffle}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => persist(new Set())}
                >
                  {dict.vocab.reset}
                </Button>
              </div>
            </div>

            {mode === "cards" ? (
              <Card className="relative overflow-hidden p-6 sm:p-8">
                <div className="flex items-center justify-between gap-3">
                  <Badge tone="neutral">
                    {index + 1} / {orderedWords.length}
                  </Badge>
                  {current?.topic ? <Badge tone="accent">{current.topic}</Badge> : null}
                </div>

                <div className="mt-8 text-center">
                  <p className="font-display text-5xl tracking-[-0.03em] text-ink sm:text-6xl">
                    {current?.word}
                  </p>
                  <p className="mt-2 text-xs uppercase tracking-[0.18em] text-ink-muted">
                    {current?.partOfSpeech}
                  </p>

                  {revealed ? (
                    <div className="mx-auto mt-6 max-w-lg space-y-3 text-left">
                      <p className="text-base leading-7 text-ink">{current?.definition}</p>
                      <p className="rounded-2xl border border-line/60 bg-white/40 px-4 py-3 text-sm italic leading-6 text-ink-muted dark:bg-white/5">
                        {current?.example}
                      </p>
                      {current?.tip ? (
                        <p className="rounded-2xl border border-accent-300/50 bg-accent-50/60 px-4 py-3 text-sm leading-6 text-accent-900 dark:bg-accent-700/15 dark:text-accent-50">
                          <span className="font-semibold">{dict.vocab.tipsTitle}: </span>
                          {current.tip}
                        </p>
                      ) : null}
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setRevealed(true)}
                      className="mt-8 rounded-full border border-brand-700/25 bg-brand-700/10 px-6 py-3 text-sm font-semibold text-brand-800 transition-colors hover:bg-brand-700/15 dark:text-brand-200"
                    >
                      {dict.vocab.showMeaning}
                    </button>
                  )}
                </div>

                <div className="mt-8 flex flex-wrap items-center justify-center gap-2">
                  <Button type="button" variant="secondary" onClick={() => markReview(current.id)}>
                    {dict.vocab.review}
                  </Button>
                  <Button type="button" onClick={() => markKnown(current.id)}>
                    {dict.vocab.know}
                  </Button>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-line/50 pt-4">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setRevealed(false);
                      setIndex((value) => (value - 1 + orderedWords.length) % orderedWords.length);
                    }}
                  >
                    ← {dict.vocab.previous}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setRevealed(false);
                      setIndex((value) => (value + 1) % orderedWords.length);
                    }}
                  >
                    {dict.vocab.next} →
                  </Button>
                </div>
              </Card>
            ) : (
              <div className="space-y-2.5">
                {orderedWords.map((word) => (
                  <Card key={word.id} className="p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-base font-semibold text-ink">
                          {word.word}{" "}
                          <span className="text-xs font-normal uppercase tracking-wide text-ink-muted">
                            {word.partOfSpeech}
                          </span>
                        </p>
                        <p className="mt-0.5 text-sm text-ink-muted">{word.definition}</p>
                      </div>
                      {known.has(word.id) ? <Badge tone="success">{dict.vocab.knownTag}</Badge> : null}
                    </div>
                    <p className="mt-2 text-sm italic text-ink-muted">{word.example}</p>
                    {word.tip ? <p className="mt-1.5 text-xs leading-5 text-ink-muted">💡 {word.tip}</p> : null}
                  </Card>
                ))}
              </div>
            )}
          </div>

          <aside className="space-y-4">
            <Card className="p-6">
              <h2 className="text-sm font-semibold text-ink">{dict.vocab.progress}</h2>
              <p className="mt-2 text-sm text-ink-muted">
                {t(dict.vocab.mastered, { known: mastered, total: words.length })}
              </p>
              <Progress value={percentage} label={dict.vocab.progress} className="mt-3" />
              <p className="mt-2 text-xs text-ink-muted">{percentage}%</p>
            </Card>
            <Card className="p-6 text-sm leading-6 text-ink-muted">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-ink-muted">
                {dict.vocab.tipsTitle}
              </p>
              <p className="mt-2">{dict.vocab.subtitle}</p>
            </Card>
          </aside>
        </div>
      )}
    </div>
  );
}
