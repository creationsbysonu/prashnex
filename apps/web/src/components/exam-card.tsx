import Link from "next/link";
import { Badge, Card } from "@prashnex/ui";
import type { Dictionary, Locale } from "@/i18n";
import { t } from "@/i18n";
import type { ExamSummaryDto } from "@/lib/types";
import { isNotesFirstExam, mockTestsComingSoon } from "@/lib/study-notes";
import { ExamGlyph } from "@/components/graphics/exam-glyph";

export function ExamCard({
  exam,
  locale,
  dict,
}: {
  exam: ExamSummaryDto;
  locale: Locale;
  dict: Dictionary;
}) {
  const name = locale === "ne" && exam.nameNe ? exam.nameNe : exam.name;
  const notesFirst = isNotesFirstExam(exam.slug);
  const comingSoon = mockTestsComingSoon(exam.slug);
  return (
    <Card className="group flex h-full flex-col p-5 transition-all duration-300 hover:-translate-y-1 hover:shadow-[var(--shadow-lift)]">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <span className="mb-4 grid size-11 place-items-center rounded-2xl border border-white/60 bg-white/35 shadow-[inset_0_1px_0_rgb(255_255_255/0.6)] dark:border-white/10 dark:bg-white/5">
            <ExamGlyph slug={exam.slug} />
          </span>
          <h3
            className="font-display text-xl leading-tight tracking-[-0.02em] text-ink"
            lang={locale === "ne" && exam.nameNe ? "ne" : "en"}
          >
            {name}
          </h3>
          <p className="mt-2 text-[13px] leading-5 text-ink-muted">{exam.tagline}</p>
        </div>
        <Badge tone={exam.questionCount > 0 ? "brand" : "neutral"} className="shrink-0">
          {t(dict.exams.questionsCount, { count: exam.questionCount })}
        </Badge>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] text-ink-muted">
        <span>{t(dict.exams.topicsCount, { count: exam.topicCount })}</span>
        {exam.version ? (
          <span className="before:mr-3 before:text-line before:content-['/']">
            {dict.exams.version} {exam.version}
          </span>
        ) : null}
        {exam.languages.includes("ne") ? (
          <span className="before:mr-3 before:text-line before:content-['/']">EN · नेपाली</span>
        ) : null}
      </div>

      {comingSoon ? (
        <p className="mt-3 inline-flex w-fit items-center gap-1.5 rounded-full border border-accent-600/25 bg-accent-50/60 px-2.5 py-1 text-[10.5px] font-semibold text-accent-800 dark:bg-accent-900/20 dark:text-accent-200">
          <span className="size-1.5 rounded-full bg-accent-600" aria-hidden="true" />
          {dict.exams.mockSoonShort}
        </p>
      ) : null}

      <div className="mt-auto pt-6">
        <Link
          href={`/${locale}/exams/${exam.slug}`}
          className="flex items-center justify-between border-t border-line/55 pt-4 text-xs font-semibold text-brand-800 transition-colors hover:text-brand-950"
        >
          {notesFirst ? dict.exams.viewNotes : dict.exams.openExam}
          <span
            className="grid size-7 place-items-center rounded-full border border-brand-700/15 transition-transform duration-300 group-hover:translate-x-0.5"
            aria-hidden="true"
          >
            →
          </span>
        </Link>
      </div>
    </Card>
  );
}
