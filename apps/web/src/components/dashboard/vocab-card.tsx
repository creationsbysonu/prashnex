"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/client";
import { t, type Locale } from "@/i18n";
import type { VocabExamDto } from "@/lib/types";

export function VocabCard({
  locale,
  examSlug,
  title,
  body,
  cta,
  masteredLabel,
}: {
  locale: Locale;
  examSlug: string;
  title: string;
  body: string;
  cta: string;
  masteredLabel: string;
}) {
  const [exam, setExam] = useState<VocabExamDto | null>(null);
  const [known, setKnown] = useState(0);

  useEffect(() => {
    let active = true;
    apiFetch<{ exams: VocabExamDto[] }>("/vocab")
      .then((data) => {
        if (!active) return;
        const match = data.exams.find((entry) => entry.slug === examSlug) ?? data.exams[0] ?? null;
        setExam(match);
        if (match) {
          try {
            const raw = window.localStorage.getItem(`prashnex:vocab:${match.slug}`);
            const parsed = raw ? (JSON.parse(raw) as unknown) : [];
            setKnown(Array.isArray(parsed) ? parsed.length : 0);
          } catch {
            setKnown(0);
          }
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [examSlug]);

  if (!exam) return null;
  const percentage = exam.wordCount > 0 ? Math.round((known / exam.wordCount) * 100) : 0;

  return (
    <section className="border border-[#cfcfc8] bg-white">
      <div className="flex items-center justify-between gap-3 border-b border-[#e7e7e1] bg-[#fafaf7] px-4 py-2.5">
        <h2 className="text-[10px] font-semibold uppercase tracking-[0.15em] text-[#6b7280]">
          {title}
        </h2>
        <span className="border border-[var(--exam-accent)]/40 bg-[#eef4fb] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--exam-accent)]">
          {exam.name}
        </span>
      </div>
      <div className="px-4 py-3.5">
        <p className="text-[11.5px] leading-5 text-[#6b7280]">{body}</p>
        <p className="mt-2 text-[12.5px] font-semibold text-[#111827]">
          {t(masteredLabel, { known, total: exam.wordCount })}
        </p>
        <div className="mt-2 h-1.5 w-full bg-[#ecece6]" aria-hidden="true">
          <div
            className="h-full bg-[var(--exam-accent)]"
            style={{ width: `${Math.max(0, Math.min(100, percentage))}%` }}
          />
        </div>
        <Link
          href={`/${locale}/vocab?exam=${exam.slug}`}
          className="mt-3 inline-flex h-8 items-center border border-[#b9b9b3] bg-[#f7f7f3] px-3 text-[11.5px] font-semibold text-[#1f2937] hover:bg-[#ecece6]"
        >
          {cta}
        </Link>
      </div>
    </section>
  );
}
