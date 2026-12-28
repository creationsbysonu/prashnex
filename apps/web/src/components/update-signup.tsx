"use client";

import { useState, type FormEvent } from "react";
import { Alert, Button, Input, Label } from "@prashnex/ui";
import type { Dictionary, Locale } from "@/i18n";
import { t } from "@/i18n";
import { ApiError, apiFetch } from "@/lib/client";
import { forumExamName } from "@/lib/forum";
import type { DailyExamDto, DailyExamListDto, MeDto } from "@/lib/types";

export function UpdateSignup({
  locale,
  labels,
  user,
}: {
  locale: Locale;
  labels: Dictionary["updates"];
  user?: MeDto | null;
}) {
  const userExams: DailyExamDto[] =
    user?.exams.map((exam) => ({ slug: exam.slug, name: exam.name, nameNe: exam.nameNe })) ?? [];
  const primaryExam = user?.exams.find((exam) => exam.isPrimary) ?? user?.exams[0];
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState(user?.email ?? "");
  const [exams, setExams] = useState<DailyExamDto[]>(userExams);
  const [examSlug, setExamSlug] = useState(primaryExam?.slug ?? "");
  const [examsLoaded, setExamsLoaded] = useState(userExams.length > 0);
  const [loadingExams, setLoadingExams] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedFor, setSavedFor] = useState<string | null>(null);

  async function loadExams() {
    if (examsLoaded || loadingExams) return;
    setLoadingExams(true);
    try {
      const data = await apiFetch<DailyExamListDto>("/daily/exams");
      setExams(data.exams);
      setExamSlug((current) =>
        current && data.exams.some((exam) => exam.slug === current)
          ? current
          : data.exams[0]?.slug ?? "",
      );
      setExamsLoaded(true);
    } catch {
      setError(labels.error);
    } finally {
      setLoadingExams(false);
    }
  }

  function toggle() {
    const next = !open;
    setOpen(next);
    if (next) {
      setError(null);
      setSavedFor(null);
      void loadExams();
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    setSavedFor(null);
    try {
      await apiFetch<{ ok: boolean }>("/updates/subscribe", {
        method: "POST",
        body: JSON.stringify({
          email: email.trim(),
          examSlug,
          locale,
        }),
      });
      const selected = exams.find((exam) => exam.slug === examSlug);
      setSavedFor(selected ? forumExamName(selected, locale) : examSlug);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : labels.error);
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="mt-10 rounded-lg border border-line/70 bg-surface px-5 py-4">
      <button
        type="button"
        onClick={toggle}
        aria-expanded={open}
        aria-controls="updates-signup-form"
        className="flex w-full items-start justify-between gap-4 text-left"
      >
        <span>
          <span className="block text-sm font-semibold text-ink">{labels.title}</span>
          <span className="mt-1 block text-xs leading-5 text-ink-muted">{labels.body}</span>
        </span>
        <span
          aria-hidden="true"
          className="mt-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded-full border border-line text-sm font-semibold text-ink-muted"
        >
          {open ? "−" : "+"}
        </span>
      </button>

      {open ? (
        <form id="updates-signup-form" onSubmit={submit} className="mt-5 max-w-xl space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="updates-email">{labels.emailLabel}</Label>
              <Input
                id="updates-email"
                type="email"
                autoComplete="email"
                required
                maxLength={254}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder={labels.emailPlaceholder}
              />
            </div>
            <div>
              <Label htmlFor="updates-exam">{labels.examLabel}</Label>
              {loadingExams && exams.length === 0 ? (
                <p className="mt-2 text-xs text-ink-muted">{labels.submitting}</p>
              ) : exams.length === 0 ? (
                <p className="mt-2 text-xs text-ink-muted">{labels.noExams}</p>
              ) : (
                <select
                  id="updates-exam"
                  required
                  value={examSlug}
                  onChange={(event) => setExamSlug(event.target.value)}
                  className="h-10 w-full rounded-md border border-line bg-surface px-3 text-sm text-ink focus-visible:border-brand-600 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-600"
                >
                  <option value="" disabled>
                    {labels.examPlaceholder}
                  </option>
                  {exams.map((exam) => (
                    <option key={exam.slug} value={exam.slug}>
                      {forumExamName(exam, locale)}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          {user ? <p className="text-[11px] leading-5 text-ink-muted">{labels.signInHint}</p> : null}

          {savedFor ? <Alert tone="success" title={t(labels.success, { exam: savedFor })} /> : null}
          {error ? <Alert tone="danger" title={error} /> : null}

          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="submit"
              size="sm"
              loading={pending}
              loadingLabel={labels.submitting}
              disabled={!examSlug || !email.trim()}
            >
              {labels.submit}
            </Button>
            <span className="text-[11px] leading-5 text-ink-muted">{labels.privacy}</span>
          </div>
        </form>
      ) : null}
    </div>
  );
}
