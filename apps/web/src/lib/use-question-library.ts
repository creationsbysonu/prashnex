"use client";

import { useState } from "react";
import { apiFetch } from "./client";

/**
 * Shared bookmark/note state for a single question. Both the result review and the saved
 * library use the same endpoints, so the optimistic state stays consistent between screens.
 */
export function useQuestionLibrary(
  questionId: string,
  initialBookmarked: boolean,
  initialNote: string | null,
) {
  const [bookmarked, setBookmarked] = useState(initialBookmarked);
  const [note, setNote] = useState(initialNote);
  const [bookmarkPending, setBookmarkPending] = useState(false);
  const [notePending, setNotePending] = useState(false);
  const [failed, setFailed] = useState(false);

  async function toggleBookmark(): Promise<boolean> {
    if (bookmarkPending) return false;
    setBookmarkPending(true);
    setFailed(false);
    try {
      if (bookmarked) {
        await apiFetch(`/library/questions/${questionId}/bookmark`, { method: "DELETE" });
        setBookmarked(false);
      } else {
        await apiFetch(`/library/questions/${questionId}/bookmark`, { method: "PUT" });
        setBookmarked(true);
      }
      return true;
    } catch {
      setFailed(true);
      return false;
    } finally {
      setBookmarkPending(false);
    }
  }

  async function saveNote(body: string): Promise<boolean> {
    if (notePending) return false;
    setNotePending(true);
    setFailed(false);
    try {
      const response = await apiFetch<{ note: { body: string } }>(
        `/library/questions/${questionId}/note`,
        { method: "PUT", body: JSON.stringify({ body }) },
      );
      setNote(response.note.body);
      return true;
    } catch {
      setFailed(true);
      return false;
    } finally {
      setNotePending(false);
    }
  }

  async function removeNote(): Promise<boolean> {
    if (notePending) return false;
    setNotePending(true);
    setFailed(false);
    try {
      await apiFetch(`/library/questions/${questionId}/note`, { method: "DELETE" });
      setNote(null);
      return true;
    } catch {
      setFailed(true);
      return false;
    } finally {
      setNotePending(false);
    }
  }

  return {
    bookmarked,
    note,
    bookmarkPending,
    notePending,
    failed,
    toggleBookmark,
    saveNote,
    removeNote,
  };
}
