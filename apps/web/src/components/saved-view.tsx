"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Alert, Badge, Button, Card, EmptyState } from "@prashnex/ui";
import { ApiError, apiFetch } from "@/lib/client";
import { t, type Dictionary, type Locale } from "@/i18n";
import type { SavedQuestionsDto } from "@/lib/types";
import { SavedQuestionActions } from "@/components/saved-question-actions";

interface SavedItem {
  id: string;
  publicId: string;
  stem: string;
  language: "en" | "ne";
  difficulty: string;
  kind: string;
  topic: { id: string; name: string; nameNe: string | null };
  bookmarked: boolean;
  noteBody: string | null;
}

export function SavedView({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const [items, setItems] = useState<SavedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const data = await apiFetch<SavedQuestionsDto>("/library/saved");
        if (!active) return;
        setItems(
          data.questions.map((question) => ({
            id: question.id,
            publicId: question.publicId,
            stem: question.stem,
            language: question.language,
            difficulty: question.difficulty,
            kind: question.kind,
            topic: question.topic,
            bookmarked: Boolean(question.bookmarkedAt),
            noteBody: question.note?.body ?? null,
          })),
        );
      } catch (caught) {
        if (!active) return;
        setError(
          caught instanceof ApiError && caught.status === 401
            ? dict.saved.notSignedIn
            : dict.common.error,
        );
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [dict.common.error, dict.saved.notSignedIn]);

  const counts = useMemo(
    () => ({
      bookmarks: items.filter((item) => item.bookmarked).length,
      notes: items.filter((item) => item.noteBody !== null).length,
    }),
    [items],
  );

  function updateItem(id: string, state: { bookmarked: boolean; note: string | null }) {
    setItems((current) => {
      if (!state.bookmarked && state.note === null) {
        return current.filter((item) => item.id !== id);
      }
      return current.map((item) =>
        item.id === id ? { ...item, bookmarked: state.bookmarked, noteBody: state.note } : item,
      );
    });
  }

  return (
    <div className="page-container py-10 sm:py-14">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <p className="eyebrow">{dict.nav.saved}</p>
          <h1 className="mt-3 text-4xl leading-[1.05] tracking-[-0.04em] text-ink sm:text-5xl">
            {dict.saved.title}
          </h1>
          <p className="mt-3 text-sm leading-6 text-ink-muted">{dict.saved.subtitle}</p>
        </div>
        {items.length > 0 ? (
          <p className="text-xs text-ink-muted">{t(dict.saved.countSummary, counts)}</p>
        ) : null}
      </header>

      {error ? (
        <div className="mt-6">
          <Alert tone="danger" title={error} />
        </div>
      ) : null}

      {loading ? (
        <p className="mt-8 text-sm text-ink-muted" role="status">
          {dict.saved.loading}
        </p>
      ) : items.length === 0 && !error ? (
        <div className="mt-8">
          <EmptyState
            title={dict.saved.emptyTitle}
            description={dict.saved.emptyBody}
            action={
              <Link href={`/${locale}/progress`}>
                <Button>{dict.saved.openResults}</Button>
              </Link>
            }
          />
        </div>
      ) : (
        <div className="mt-7 space-y-4">
          {items.map((item) => (
            <Card key={item.id} className="overflow-hidden">
              <div className="flex flex-wrap items-center gap-2 border-b border-line/55 bg-white/20 px-5 py-3 dark:bg-white/5">
                <Badge tone="neutral">{item.topic.name}</Badge>
                <Badge tone="neutral">{item.difficulty.toLowerCase()}</Badge>
                {item.kind !== "MCQ" ? <Badge tone="accent">{item.kind}</Badge> : null}
                <span className="ml-auto text-xs text-ink-muted">#{item.publicId}</span>
              </div>
              <div className="px-5 py-4">
                <p className="text-sm font-medium leading-6 text-ink" lang={item.language}>
                  {item.stem}
                </p>
                <div className="mt-4 border-t border-line/50 pt-3">
                  <SavedQuestionActions
                    questionId={item.id}
                    initialBookmarked={item.bookmarked}
                    initialNote={item.noteBody}
                    labels={dict.saved}
                    onChange={(state) => updateItem(item.id, state)}
                  />
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
