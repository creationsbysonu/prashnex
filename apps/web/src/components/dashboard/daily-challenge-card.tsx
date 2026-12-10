"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Badge, Button, Card } from "@prashnex/ui";
import { ApiError, apiFetch } from "@/lib/client";
import type { Locale } from "@/i18n";
import type { DashboardDto } from "@/lib/types";

export function DailyChallengeCard({
  locale,
  challenge,
  labels,
  questionsLabel,
  errorLabel,
}: {
  locale: Locale;
  challenge: DashboardDto["dailyChallenge"];
  questionsLabel: string;
  labels: {
    title: string;
    body: string;
    start: string;
    resume: string;
    completed: string;
    score: string;
    meta: string;
  };
  errorLabel: string;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function start() {
    setPending(true);
    setError(null);
    try {
      const attempt = await apiFetch<{ id: string }>("/attempts/daily", { method: "POST" });
      router.push(`/${locale}/practice/session/${attempt.id}`);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : errorLabel);
      setPending(false);
    }
  }

  return (
    <Card className="overflow-hidden border-accent-300/60 p-6 sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-lg">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="accent">{labels.title}</Badge>
            <span className="text-[11px] text-ink-muted">
              {labels.meta} · {challenge.date}
            </span>
          </div>
          <p className="mt-3 text-sm leading-6 text-ink-muted">{labels.body}</p>
        </div>

        {challenge.completed ? (
          <div className="text-right">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-accent-700">
              {labels.completed}
            </p>
            <p className="mt-1 font-display text-4xl tabular-nums leading-none text-ink">
              {challenge.percentage === null ? "—" : `${Math.round(challenge.percentage)}%`}
            </p>
            <p className="mt-1 text-[11px] text-ink-muted">{labels.score}</p>
          </div>
        ) : null}
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        {challenge.completed && challenge.attemptId ? (
          <Link href={`/${locale}/results/${challenge.attemptId}`}>
            <Button variant="secondary" size="sm">
              {labels.completed}
            </Button>
          </Link>
        ) : challenge.attemptId ? (
          <Link href={`/${locale}/practice/session/${challenge.attemptId}`}>
            <Button size="sm">{labels.resume}</Button>
          </Link>
        ) : (
          <Button size="sm" onClick={() => void start()} disabled={pending}>
            {pending ? "…" : labels.start}
          </Button>
        )}
        <span className="text-xs text-ink-muted">
          {challenge.targetQuestions} {questionsLabel}
        </span>
      </div>

      {error ? (
        <p role="alert" className="mt-3 text-xs text-danger-700 dark:text-danger-500">
          {error}
        </p>
      ) : null}
    </Card>
  );
}
