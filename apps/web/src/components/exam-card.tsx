import Link from "next/link";
import { Card } from "@prashnex/ui";
import type { Dictionary, Locale } from "@/i18n";
import { t } from "@/i18n";
import type { ExamSummaryDto } from "@/lib/types";
import { isNotesFirstExam, mockTestsComingSoon, studyNotesForExam } from "@/lib/study-notes";
import { ExamGlyph } from "@/components/graphics/exam-glyph";

export function ExamCard({
  exam,
  locale,
  dict,
  index,
}: {
  exam: ExamSummaryDto;
  locale: Locale;
  dict: Dictionary;
  index?: number;
}) {
  const name = locale === "ne" && exam.nameNe ? exam.nameNe : exam.name;
  const notesFirst = isNotesFirstExam(exam.slug);
  const comingSoon = mockTestsComingSoon(exam.slug);
  const notesCount = studyNotesForExam(exam.slug).length + (exam.uploadedNotesCount ?? 0);
  const mockCount = exam.mockTestCount ?? 0;
  return (
    <Card className="group flex h-full flex-col p-5 transition-colors hover:border-brand-600/50">
      <div className="flex items-start justify-between gap-3">
        <span className="font-mono text-[10px] tabular-nums text-ink-muted">
          {typeof index === "number" ? String(index + 1).padStart(2, "0") : ""}
        </span>
        <ExamGlyph slug={exam.slug} className="size-8 text-brand-700 dark:text-brand-300" />
      </div>

      <h3
        className="mt-4 font-display text-[21px] leading-[1.12] tracking-[-0.02em] text-ink"
        lang={locale === "ne" && exam.nameNe ? "ne" : "en"}
      >
        {name}
      </h3>
      <p className="mt-2 text-[13px] leading-5 text-ink-muted">{exam.tagline}</p>

      <div className="mt-4 space-y-1 border-t border-line/70 pt-3 text-[11px] leading-5 text-ink-muted">
        <p>{t(dict.exams.notesAvailable, { count: notesCount })}</p>
        <p>
          {comingSoon
            ? dict.exams.mockSoonShort
            : mockCount > 0
              ? t(dict.exams.mockCount, { count: mockCount })
              : dict.exams.noMocks}
        </p>
        <p>{t(dict.exams.questionsCount, { count: exam.questionCount })}</p>
        <p>
          {t(dict.exams.topicsCount, { count: exam.topicCount })}
          {exam.version ? ` · ${exam.version}` : ""}
          {exam.languages.includes("ne") ? " · EN / नेपाली" : ""}
        </p>
      </div>

      <div className="mt-auto pt-5">
        <Link
          href={`/${locale}/exams/${exam.slug}`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-800 underline decoration-brand-700/25 underline-offset-4 transition-colors hover:decoration-brand-700 dark:text-brand-200"
        >
          {notesFirst ? dict.exams.viewNotes : dict.exams.openExam}
          <span
            className="transition-transform group-hover:translate-x-0.5"
            aria-hidden="true"
          >
            →
          </span>
        </Link>
      </div>
    </Card>
  );
}
