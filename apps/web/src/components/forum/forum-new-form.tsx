"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Alert, Button, Input, Label } from "@prashnex/ui";
import type { Dictionary, Locale } from "@/i18n";
import { t } from "@/i18n";
import { ApiError, apiFetch } from "@/lib/client";
import { showRouteRipple } from "@/lib/route-ripple";
import { forumExamName } from "@/lib/forum";
import type { ForumExamDto, ForumThreadDto } from "@/lib/types";
import { ForumImageInput } from "./forum-image-input";

export function ForumNewForm({
  locale,
  labels,
  exams,
  initialExam,
  remainingToday,
  dailyLimit,
}: {
  locale: Locale;
  labels: Dictionary["forum"];
  exams: ForumExamDto[];
  initialExam: string;
  remainingToday: number;
  dailyLimit: number;
}) {
  const router = useRouter();
  const [examSlug, setExamSlug] = useState(
    exams.some((exam) => exam.slug === initialExam) ? initialExam : "",
  );
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [image, setImage] = useState<File | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!examSlug) {
      setError(labels.examRequiredHint);
      return;
    }
    setPending(true);
    setError(null);
    try {
      const form = new FormData();
      form.append("examSlug", examSlug);
      form.append("title", title.trim());
      form.append("body", body.trim());
      if (image) form.append("image", image, image.name);

      const created = await apiFetch<ForumThreadDto>("/forum/threads", {
        method: "POST",
        body: form,
      });
      showRouteRipple();
      router.push(`/${locale}/forum/${created.id}`);
      router.refresh();
    } catch (caught) {
      if (caught instanceof ApiError && caught.status === 401) {
        const returnTo = `/${locale}/forum/new${examSlug ? `?exam=${examSlug}` : ""}`;
        router.replace(`/${locale}/sign-in?returnTo=${encodeURIComponent(returnTo)}`);
        return;
      }
      setError(caught instanceof ApiError ? caught.message : labels.loadError);
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-8 space-y-6 rounded-lg border border-line bg-surface p-5 sm:p-7">
      <div>
        <Label htmlFor="forum-exam">{labels.examLabel}</Label>
        <select
          id="forum-exam"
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
        <p className="mt-1.5 text-xs leading-5 text-ink-muted">{labels.examRequiredHint}</p>
        <p className="mt-1.5 text-xs font-medium text-ink-muted">
          {t(labels.dailyLimitNote, { count: dailyLimit })}{" "}
          {t(labels.remainingToday, { count: remainingToday })}
        </p>
      </div>

      <div>
        <Label htmlFor="forum-title">{labels.titleLabel}</Label>
        <Input
          id="forum-title"
          required
          minLength={5}
          maxLength={140}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder={labels.titlePlaceholder}
        />
      </div>

      <div>
        <Label htmlFor="forum-body">{labels.bodyLabel}</Label>
        <textarea
          id="forum-body"
          required
          minLength={10}
          maxLength={4000}
          rows={7}
          value={body}
          onChange={(event) => setBody(event.target.value)}
          placeholder={labels.bodyPlaceholder}
          className="w-full rounded-md border border-line bg-surface px-3 py-2 text-sm leading-6 text-ink placeholder:text-ink-muted/60 focus-visible:border-brand-600 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-600"
        />
        <p className="mt-1 text-right text-[11px] tabular-nums text-ink-muted">
          {t(labels.charCount, { count: body.length, max: 4000 })}
        </p>
      </div>

      <div>
        <Label htmlFor="forum-image">{labels.imageLabel}</Label>
        <ForumImageInput id="forum-image" labels={labels} value={image} onChange={setImage} />
      </div>

      {error ? <Alert tone="danger" title={error} /> : null}

      <div className="flex flex-wrap items-center gap-3 border-t border-line/70 pt-5">
        <Button
          type="submit"
          loading={pending}
          loadingLabel={labels.posting}
          disabled={!examSlug}
        >
          {labels.postQuestion}
        </Button>
        <Link
          href={examSlug ? `/${locale}/forum?exam=${examSlug}` : `/${locale}/forum`}
          className="text-xs font-semibold text-ink-muted hover:text-ink"
        >
          {labels.backToForum}
        </Link>
      </div>
    </form>
  );
}
