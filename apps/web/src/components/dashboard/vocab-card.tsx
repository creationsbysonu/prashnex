"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Badge, Button, Card, Progress } from "@prashnex/ui";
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
    <Card className="p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold text-ink">{title}</h2>
        <Badge tone="accent">{exam.name}</Badge>
      </div>
      <p className="mt-1 text-xs leading-5 text-ink-muted">{body}</p>
      <p className="mt-3 text-sm text-ink">{t(masteredLabel, { known, total: exam.wordCount })}</p>
      <Progress value={percentage} label={title} className="mt-2" />
      <Link href={`/${locale}/vocab?exam=${exam.slug}`} className="mt-4 inline-flex">
        <Button size="sm" variant="secondary">
          {cta}
        </Button>
      </Link>
    </Card>
  );
}
