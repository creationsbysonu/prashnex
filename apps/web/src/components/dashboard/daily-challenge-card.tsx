"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { apiFetch } from "@/lib/client";
import { ApiError } from "@/lib/client";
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
    <section className="border border-[#cfcfc8] bg-white">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-[#e7e7e1] bg-[#fafaf7] px-4 py-2.5">
        <span className="border border-[var(--exam-accent)]/40 bg-[#eef4fb] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-[var(--exam-accent)]">
          {labels.title}
        </span>
        <span className="text-[11px] text-[#6b7280]">
          {labels.meta} · {challenge.date}
        </span>
      </div>
      <div className="flex flex-wrap items-start justify-between gap-4 px-4 py-4">
        <div className="max-w-lg">
          <p className="text-[12.5px] leading-5 text-[#4b5563]">{labels.body}</p>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            {challenge.completed && challenge.attemptId ? (
              <Link
                href={`/${locale}/results/${challenge.attemptId}`}
                className="inline-flex h-8 items-center border border-[#b9b9b3] bg-[#f7f7f3] px-3 text-[11.5px] font-semibold text-[#1f2937] hover:bg-[#ecece6]"
              >
                {labels.completed}
              </Link>
            ) : challenge.attemptId ? (
              <Link
                href={`/${locale}/practice/session/${challenge.attemptId}`}
                className="inline-flex h-8 items-center border border-[var(--exam-accent)] bg-[var(--exam-accent)] px-3 text-[11.5px] font-semibold text-white hover:bg-[var(--exam-accent-dark)]"
              >
                {labels.resume}
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => void start()}
                disabled={pending}
                className="inline-flex h-8 items-center border border-[var(--exam-accent)] bg-[var(--exam-accent)] px-3 text-[11.5px] font-semibold text-white hover:bg-[var(--exam-accent-dark)] disabled:opacity-50"
              >
                {pending ? "…" : labels.start}
              </button>
            )}
            <span className="text-[11px] text-[#6b7280]">
              {challenge.targetQuestions} {questionsLabel}
            </span>
          </div>
          {error ? (
            <p role="alert" className="mt-2 text-[11.5px] text-[#b3261e]">
              {error}
            </p>
          ) : null}
        </div>

        {challenge.completed ? (
          <div className="text-right">
            <p className="text-[9.5px] font-semibold uppercase tracking-[0.15em] text-[#6b7280]">
              {labels.completed}
            </p>
            <p className="mt-1 text-[32px] font-bold leading-none tabular-nums text-[#111827]">
              {challenge.percentage === null ? "—" : `${Math.round(challenge.percentage)}%`}
            </p>
            <p className="mt-1 text-[11px] text-[#6b7280]">{labels.score}</p>
          </div>
        ) : null}
      </div>
    </section>
  );
}
