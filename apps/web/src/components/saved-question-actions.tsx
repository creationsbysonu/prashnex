"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@prashnex/ui";
import { cn } from "@prashnex/ui";
import type { Dictionary } from "@/i18n";
import { useQuestionLibrary } from "@/lib/use-question-library";

export function SavedQuestionActions({
  questionId,
  initialBookmarked,
  initialNote,
  labels,
  onChange,
}: {
  questionId: string;
  initialBookmarked: boolean;
  initialNote: string | null;
  labels: Dictionary["saved"];
  onChange?: (state: { bookmarked: boolean; note: string | null }) => void;
}) {
  const library = useQuestionLibrary(questionId, initialBookmarked, initialNote);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(initialNote ?? "");
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    onChangeRef.current?.({ bookmarked: library.bookmarked, note: library.note });
  }, [library.bookmarked, library.note]);

  useEffect(() => {
    if (!savedNotice) return;
    const timer = window.setTimeout(() => setSavedNotice(null), 2200);
    return () => window.clearTimeout(timer);
  }, [savedNotice]);

  useEffect(() => {
    if (editing) textareaRef.current?.focus();
  }, [editing]);

  async function submitNote() {
    const body = draft.trim();
    if (!body) return;
    const ok = await library.saveNote(body);
    if (ok) {
      setEditing(false);
      setSavedNotice(labels.noteSaved);
    }
  }

  async function deleteNote() {
    const ok = await library.removeNote();
    if (ok) {
      setDraft("");
      setEditing(false);
      setSavedNotice(labels.noteRemoved);
    }
  }

  const chipClass =
    "inline-flex items-center gap-1.5 rounded-full border border-line/70 bg-white/40 px-3 py-1.5 text-xs font-semibold text-ink-muted transition-colors hover:bg-white/70 hover:text-ink dark:border-white/10 dark:bg-white/5 dark:hover:bg-white/10";

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          aria-pressed={library.bookmarked}
          disabled={library.bookmarkPending}
          onClick={() => {
            void library.toggleBookmark().then((ok) => ok && setSavedNotice(labels.bookmarkSaved));
          }}
          className={cn(
            chipClass,
            library.bookmarked &&
              "border-accent-400/60 bg-accent-50/70 text-accent-900 dark:bg-accent-700/20 dark:text-accent-100",
          )}
        >
          <span aria-hidden="true">{library.bookmarked ? "★" : "☆"}</span>
          {library.bookmarked ? labels.bookmarked : labels.bookmark}
        </button>

        <button
          type="button"
          aria-expanded={editing}
          onClick={() => setEditing((value) => !value)}
          className={chipClass}
        >
          {library.note ? labels.editNote : labels.addNote}
        </button>

        {savedNotice ? (
          <span role="status" className="text-xs text-success-700 dark:text-success-500">
            {savedNotice}
          </span>
        ) : null}
      </div>

      {library.failed ? (
        <p role="alert" className="mt-2 text-xs text-danger-700 dark:text-danger-500">
          {labels.error}
        </p>
      ) : null}

      {library.note && !editing ? (
        <div className="mt-3 rounded-2xl border border-accent-300/40 bg-accent-50/40 px-4 py-3 dark:border-accent-700/30 dark:bg-accent-700/10">
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-accent-800 dark:text-accent-200">
            {labels.note}
          </p>
          <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-ink">{library.note}</p>
        </div>
      ) : null}

      {editing ? (
        <div className="mt-3 rounded-2xl border border-line/60 bg-white/30 p-3 dark:border-white/10 dark:bg-white/5">
          <label htmlFor={`note-${questionId}`} className="text-xs font-semibold text-ink">
            {labels.note}
          </label>
          <textarea
            id={`note-${questionId}`}
            ref={textareaRef}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            maxLength={4000}
            rows={4}
            placeholder={labels.notePlaceholder}
            className="mt-1.5 w-full resize-y rounded-xl border border-line/70 bg-white/60 px-3 py-2 text-sm text-ink placeholder:text-ink-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600/30 dark:border-white/10 dark:bg-white/5"
          />
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] text-ink-muted">{draft.trim().length} / 4000</span>
            <div className="flex flex-wrap gap-2">
              {library.note ? (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  disabled={library.notePending}
                  onClick={() => void deleteNote()}
                >
                  {labels.removeNote}
                </Button>
              ) : null}
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() => {
                  setDraft(library.note ?? "");
                  setEditing(false);
                }}
              >
                {labels.cancel}
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={library.notePending || draft.trim().length === 0}
                onClick={() => void submitNote()}
              >
                {library.notePending ? labels.saving : labels.saveNote}
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
