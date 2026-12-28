"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Alert, Badge, Button, cn, Label } from "@prashnex/ui";
import type { Dictionary, Locale } from "@/i18n";
import { t } from "@/i18n";
import { ApiError, apiFetch } from "@/lib/client";
import { forumDate, forumExamName } from "@/lib/forum";
import type {
  ForumReplyCreatedDto,
  ForumReplyReactionDto,
  ForumThreadDto,
} from "@/lib/types";
import { ForumImageInput } from "./forum-image-input";

function ThumbIcon({ down = false }: { down?: boolean }) {
  return (
    <svg
      viewBox="0 0 20 20"
      className={cn("size-3.5", down && "rotate-180")}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M6.2 9.4 8.8 4a1.6 1.6 0 0 1 2.9.9v2.8h2.9a1.7 1.7 0 0 1 1.7 2l-.8 3.7a1.7 1.7 0 0 1-1.7 1.3H6.2" />
      <path d="M6.2 9.4v5.3H3.8V9.4h2.4Z" />
    </svg>
  );
}

export function ForumThreadView({
  thread,
  locale,
  labels,
  signedIn,
}: {
  thread: ForumThreadDto;
  locale: Locale;
  labels: Dictionary["forum"];
  signedIn: boolean;
}) {
  const router = useRouter();
  const [isSolved, setIsSolved] = useState(thread.isSolved);
  const [replies, setReplies] = useState(thread.replies);
  const [replyCount, setReplyCount] = useState(thread.replyCount);
  const [replyBody, setReplyBody] = useState("");
  const [replyImage, setReplyImage] = useState<File | null>(null);
  const [reactingReplyId, setReactingReplyId] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [actionPending, setActionPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [replyError, setReplyError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function toggleSolved() {
    const next = !isSolved;
    setActionPending(true);
    setError(null);
    try {
      await apiFetch(`/forum/threads/${thread.id}/solved`, {
        method: "PATCH",
        body: JSON.stringify({ solved: next }),
      });
      setIsSolved(next);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : labels.updateFailed);
    } finally {
      setActionPending(false);
    }
  }

  async function deleteThread() {
    if (!window.confirm(labels.deleteQuestionConfirm)) return;
    setActionPending(true);
    setError(null);
    try {
      await apiFetch(`/forum/threads/${thread.id}`, { method: "DELETE" });
      router.push(`/${locale}/forum?exam=${thread.exam.slug}`);
      router.refresh();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : labels.deleteFailed);
      setActionPending(false);
    }
  }

  async function deleteReply(replyId: string) {
    if (!window.confirm(labels.deleteReplyConfirm)) return;
    setActionPending(true);
    setError(null);
    try {
      await apiFetch(`/forum/replies/${replyId}`, { method: "DELETE" });
      setReplies((current) => current.filter((reply) => reply.id !== replyId));
      setReplyCount((current) => Math.max(0, current - 1));
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : labels.deleteFailed);
    } finally {
      setActionPending(false);
    }
  }

  async function reactToReply(
    reply: ForumThreadDto["replies"][number],
    reaction: "LIKE" | "DISLIKE",
  ) {
    const next = reply.viewerReaction === reaction ? null : reaction;
    setReactingReplyId(reply.id);
    setError(null);
    try {
      const data = await apiFetch<ForumReplyReactionDto>(`/forum/replies/${reply.id}/reaction`, {
        method: "PATCH",
        body: JSON.stringify({ reaction: next }),
      });
      setReplies((current) =>
        current.map((item) =>
          item.id === reply.id
            ? {
                ...item,
                likeCount: data.likeCount,
                dislikeCount: data.dislikeCount,
                viewerReaction: data.viewerReaction,
              }
            : item,
        ),
      );
    } catch (caught) {
      if (caught instanceof ApiError && caught.status === 401) {
        router.replace(
          `/${locale}/sign-in?returnTo=${encodeURIComponent(`/${locale}/forum/${thread.id}`)}`,
        );
        return;
      }
      setError(caught instanceof ApiError ? caught.message : labels.reactionFailed);
    } finally {
      setReactingReplyId(null);
    }
  }

  async function postReply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setReplyError(null);
    setNotice(null);
    try {
      const form = new FormData();
      form.append("body", replyBody.trim());
      if (replyImage) form.append("image", replyImage, replyImage.name);
      const data = await apiFetch<ForumReplyCreatedDto>(
        `/forum/threads/${thread.id}/replies`,
        { method: "POST", body: form },
      );
      setReplies((current) => [...current, data.reply]);
      setReplyCount((current) => current + 1);
      setReplyBody("");
      setReplyImage(null);
      setNotice(labels.replyPosted);
    } catch (caught) {
      if (caught instanceof ApiError && caught.status === 401) {
        router.replace(
          `/${locale}/sign-in?returnTo=${encodeURIComponent(`/${locale}/forum/${thread.id}`)}`,
        );
        return;
      }
      setReplyError(caught instanceof ApiError ? caught.message : labels.loadError);
    } finally {
      setPending(false);
    }
  }

  return (
    <div>
      <article className="rounded-lg border border-line bg-surface p-5 sm:p-7">
        <div className="flex flex-wrap items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-muted">
          <Badge tone={isSolved ? "success" : "neutral"}>{isSolved ? labels.solved : labels.open}</Badge>
          <span>{forumExamName(thread.exam, locale)}</span>
          <span aria-hidden="true">·</span>
          <time dateTime={thread.createdAt}>{forumDate(thread.createdAt, locale, true)}</time>
        </div>
        <h1 className="mt-3 font-display text-3xl leading-[1.08] tracking-[-0.025em] text-ink sm:text-4xl">
          {thread.title}
        </h1>
        <p className="mt-2 text-xs text-ink-muted">
          {t(labels.askedBy, { name: thread.author.displayName })}
        </p>
        <p className="mt-5 whitespace-pre-line text-sm leading-7 text-ink">{thread.body}</p>

        {thread.imageUrl ? (
          <a
            href={thread.imageUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-5 block w-fit"
          >
            <img
              src={thread.imageUrl}
              alt={labels.imageAlt}
              loading="lazy"
              className="max-h-[30rem] max-w-full rounded-md border border-line"
            />
          </a>
        ) : null}

        {error ? (
          <div className="mt-5">
            <Alert tone="danger" title={error} />
          </div>
        ) : null}

        {thread.isOwner ? (
          <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-line/70 pt-4">
            <Button
              type="button"
              size="sm"
              variant="secondary"
              disabled={actionPending}
              onClick={toggleSolved}
            >
              {isSolved ? labels.markOpen : labels.markSolved}
            </Button>
            <button
              type="button"
              disabled={actionPending}
              onClick={deleteThread}
              className="text-xs font-semibold text-danger-700 hover:underline disabled:opacity-60 dark:text-danger-500"
            >
              {labels.deleteQuestion}
            </button>
          </div>
        ) : null}
      </article>

      <section className="mt-10">
        <div className="flex flex-wrap items-baseline justify-between gap-3 border-t border-line pt-6">
          <h2 className="font-display text-2xl leading-tight tracking-[-0.02em] text-ink">
            {labels.replies}
          </h2>
          <span className="text-xs text-ink-muted">
            {t(labels.repliesCount, { count: replyCount })}
          </span>
        </div>

        {replies.length === 0 ? (
          <p className="mt-4 text-sm leading-6 text-ink-muted">{labels.noReplies}</p>
        ) : (
          <div className="mt-2">
            {replies.map((reply) => (
              <article key={reply.id} className="border-t border-line py-5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
                  <span>
                    {t(labels.repliedBy, { name: reply.author.displayName })} ·{" "}
                    <time dateTime={reply.createdAt}>
                      {forumDate(reply.createdAt, locale, true)}
                    </time>
                  </span>
                  {reply.isOwner ? (
                    <button
                      type="button"
                      disabled={actionPending}
                      onClick={() => deleteReply(reply.id)}
                      className="font-semibold text-danger-700 hover:underline disabled:opacity-60 dark:text-danger-500"
                    >
                      {labels.deleteReply}
                    </button>
                  ) : null}
                </div>
                <p className="mt-2 whitespace-pre-line text-sm leading-7 text-ink">{reply.body}</p>
                {reply.imageUrl ? (
                  <a
                    href={reply.imageUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 block w-fit"
                  >
                    <img
                      src={reply.imageUrl}
                      alt={labels.imageAlt}
                      loading="lazy"
                      className="max-h-80 max-w-full rounded-md border border-line"
                    />
                  </a>
                ) : null}
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    aria-pressed={reply.viewerReaction === "LIKE"}
                    disabled={reactingReplyId === reply.id}
                    onClick={() => void reactToReply(reply, "LIKE")}
                    className={cn(
                      "inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-xs font-semibold transition-colors disabled:cursor-wait disabled:opacity-60",
                      reply.viewerReaction === "LIKE"
                        ? "border-brand-700 bg-brand-50 text-brand-800 dark:bg-brand-700/20 dark:text-brand-100"
                        : "border-line bg-surface text-ink-muted hover:border-brand-600/50 hover:text-ink",
                    )}
                  >
                    <ThumbIcon />
                    <span>{labels.like}</span>
                    <span className="tabular-nums">{reply.likeCount}</span>
                  </button>
                  <button
                    type="button"
                    aria-pressed={reply.viewerReaction === "DISLIKE"}
                    disabled={reactingReplyId === reply.id}
                    onClick={() => void reactToReply(reply, "DISLIKE")}
                    className={cn(
                      "inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-xs font-semibold transition-colors disabled:cursor-wait disabled:opacity-60",
                      reply.viewerReaction === "DISLIKE"
                        ? "border-danger-700/50 bg-danger-50 text-danger-700 dark:bg-danger-700/15 dark:text-danger-500"
                        : "border-line bg-surface text-ink-muted hover:border-danger-700/40 hover:text-ink",
                    )}
                  >
                    <ThumbIcon down />
                    <span>{labels.dislike}</span>
                    <span className="tabular-nums">{reply.dislikeCount}</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="mt-8 rounded-lg border border-line bg-surface p-5 sm:p-6">
        {signedIn ? (
          <form onSubmit={postReply} className="space-y-4">
            <div>
              <Label htmlFor="forum-reply">{labels.replyTitle}</Label>
              <textarea
                id="forum-reply"
                required
                minLength={2}
                maxLength={2000}
                rows={4}
                value={replyBody}
                onChange={(event) => setReplyBody(event.target.value)}
                placeholder={labels.replyPlaceholder}
                className="w-full rounded-md border border-line bg-surface px-3 py-2 text-sm leading-6 text-ink placeholder:text-ink-muted/60 focus-visible:border-brand-600 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-600"
              />
            </div>
            <div>
              <Label htmlFor="forum-reply-image">{labels.imageLabel}</Label>
              <ForumImageInput
                id="forum-reply-image"
                labels={labels}
                value={replyImage}
                onChange={setReplyImage}
              />
            </div>
            {replyError ? <Alert tone="danger" title={replyError} /> : null}
            {notice ? (
              <p role="status" className="text-xs font-semibold text-success-700 dark:text-success-50">
                {notice}
              </p>
            ) : null}
            <div className="border-t border-line/70 pt-4">
              <Button
                type="submit"
                loading={pending}
                loadingLabel={labels.postingReply}
                disabled={replyBody.trim().length < 2}
              >
                {labels.postReply}
              </Button>
            </div>
          </form>
        ) : (
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <p className="text-sm leading-6 text-ink-muted">{labels.signInPrompt}</p>
            <Link
              href={`/${locale}/sign-in?returnTo=${encodeURIComponent(`/${locale}/forum/${thread.id}`)}`}
              className="shrink-0"
            >
              <Button size="sm">{labels.signInCta}</Button>
            </Link>
          </div>
        )}
      </section>
    </div>
  );
}
