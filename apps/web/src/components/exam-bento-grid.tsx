import Link from "next/link";
import { cn } from "@prashnex/ui";
import type { Dictionary, Locale } from "@/i18n";
import type { ExamSummaryDto } from "@/lib/types";
import { isNotesFirstExam, mockTestsComingSoon, studyNotesForExam } from "@/lib/study-notes";
import { ExamLogo } from "@/components/graphics/exam-logo";

interface ExamStats {
  questions: number;
  topics: number;
  notes: number;
  mockLabel: string;
  mockValue: string | number;
  notesFirst: boolean;
}

function statsFor(exam: ExamSummaryDto, dict: Dictionary): ExamStats {
  const notesFirst = isNotesFirstExam(exam.slug);
  const comingSoon = mockTestsComingSoon(exam.slug);
  const notes = studyNotesForExam(exam.slug).length + (exam.uploadedNotesCount ?? 0);
  const mockCount = exam.mockTestCount ?? 0;
  return {
    questions: exam.questionCount,
    topics: exam.topicCount,
    notes,
    mockLabel: dict.exams.mockTests,
    mockValue: comingSoon
      ? dict.exams.mockComingSoon
      : mockCount > 0
        ? mockCount
        : dict.exams.mockComingSoon,
    notesFirst,
  };
}

function StatTile({
  label,
  value,
  tone = "plain",
}: {
  label: string;
  value: string | number;
  tone?: "plain" | "brand";
}) {
  return (
    <div
      className={cn(
        "flex flex-col-reverse justify-end rounded-md border px-2.5 py-2",
        tone === "brand"
          ? "border-brand-200/70 bg-brand-50/80 dark:border-brand-800 dark:bg-brand-950/40"
          : "border-line/70 bg-page/55",
      )}
    >
      <dt className="mt-0.5 truncate text-[9.5px] font-semibold uppercase tracking-[0.1em] text-ink-muted">
        {label}
      </dt>
      <dd
        className={cn(
          "text-ink",
          typeof value === "number"
            ? "font-display text-[22px] leading-none tabular-nums"
            : "pt-0.5 text-[10.5px] font-semibold leading-4",
        )}
      >
        {value}
      </dd>
    </div>
  );
}

function LanguageChip({ languages }: { languages: string[] }) {
  if (!languages.includes("ne")) return null;
  return (
    <span className="rounded-full border border-line bg-surface/80 px-2 py-0.5 text-[9.5px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
      EN / नेपाली
    </span>
  );
}

function FeaturedExamCard({
  exam,
  locale,
  dict,
  index,
}: {
  exam: ExamSummaryDto;
  locale: Locale;
  dict: Dictionary;
  index: number;
}) {
  const name = locale === "ne" && exam.nameNe ? exam.nameNe : exam.name;
  const stats = statsFor(exam, dict);
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-xl border border-line bg-surface p-6 transition-colors hover:border-brand-600/50 sm:col-span-2 sm:p-7 lg:col-span-6 lg:row-span-2">
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -right-20 -top-24 size-72 rounded-full bg-gradient-to-br from-brand-300/30 via-accent-200/25 to-transparent blur-2xl transition-transform duration-500 group-hover:scale-110 dark:from-brand-500/20 dark:via-accent-500/10"
      />
      <div className="relative flex items-start justify-between gap-3">
        <span className="font-mono text-[10px] tabular-nums text-ink-muted">
          {String(index + 1).padStart(2, "0")}
        </span>
        <LanguageChip languages={exam.languages} />
      </div>

      <ExamLogo slug={exam.slug} className="relative mt-5 h-16 w-56 bg-white" />

      <h3
        className="relative mt-5 font-display text-[28px] leading-[1.06] tracking-[-0.025em] text-ink sm:text-[32px]"
        lang={locale === "ne" && exam.nameNe ? "ne" : "en"}
      >
        {name}
      </h3>
      {exam.tagline ? (
        <p className="relative mt-2 max-w-md text-sm leading-6 text-ink-muted">{exam.tagline}</p>
      ) : null}
      {exam.description ? (
        <p className="relative mt-3 line-clamp-3 max-w-lg text-[12.5px] leading-6 text-ink-muted">
          {exam.description}
        </p>
      ) : null}

      <dl className="relative mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-2">
        <StatTile label={dict.common.questions} value={stats.questions} tone="brand" />
        <StatTile label={dict.common.topics} value={stats.topics} />
        <StatTile label={dict.exams.notesEyebrow} value={stats.notes} />
        <StatTile label={stats.mockLabel} value={stats.mockValue} />
      </dl>

      <nav
        aria-label={dict.exams.tabsLabel}
        className="relative mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4"
      >
        {[
          { id: "mock-tests", label: dict.exams.tabMock },
          { id: "notes", label: dict.exams.tabNotes },
          { id: "practice", label: dict.exams.tabPractice },
          { id: "syllabus", label: dict.exams.tabSyllabus },
        ].map((section) => (
          <Link
            key={section.id}
            href={`/${locale}/exams/${exam.slug}#${section.id}`}
            className="flex items-center justify-between gap-2 rounded-lg border border-line/70 bg-page/55 px-2.5 py-2 text-[11px] font-semibold text-ink transition-colors hover:border-brand-600/50 hover:bg-brand-50/60 hover:text-brand-800 dark:hover:bg-brand-950/40 dark:hover:text-brand-200"
          >
            <span className="truncate">{section.label}</span>
            <span aria-hidden="true" className="shrink-0 text-ink-muted">
              →
            </span>
          </Link>
        ))}
      </nav>

      <div className="relative mt-auto flex flex-wrap items-center gap-x-5 gap-y-3 pt-6">
        <Link
          href={`/${locale}/exams/${exam.slug}`}
          className="inline-flex h-10 items-center gap-1.5 rounded-md border border-brand-800 bg-brand-800 px-4 text-xs font-semibold text-white transition-colors hover:border-brand-700 hover:bg-brand-700"
        >
          {dict.exams.openExam}
          <span
            className="transition-transform group-hover:translate-x-0.5"
            aria-hidden="true"
          >
            →
          </span>
        </Link>
        <Link
          href={`/${locale}/exams/${exam.slug}#notes`}
          className="text-xs font-semibold text-brand-800 underline decoration-brand-700/25 underline-offset-4 transition-colors hover:decoration-brand-700 dark:text-brand-200"
        >
          {dict.exams.studyNotes} →
        </Link>
      </div>
    </article>
  );
}

function ExamCardTile({
  exam,
  locale,
  dict,
  index,
}: {
  exam: ExamSummaryDto;
  locale: Locale;
  dict: Dictionary;
  index: number;
}) {
  const name = locale === "ne" && exam.nameNe ? exam.nameNe : exam.name;
  const stats = statsFor(exam, dict);
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-xl border border-line bg-surface p-5 transition-colors hover:border-brand-600/50 lg:col-span-3">
      <div className="flex items-start justify-between gap-2">
        <span className="font-mono text-[10px] tabular-nums text-ink-muted">
          {String(index + 1).padStart(2, "0")}
        </span>
        <ExamLogo slug={exam.slug} className="h-11 w-36" />
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <h3
          className="font-display text-[20px] leading-[1.14] tracking-[-0.02em] text-ink"
          lang={locale === "ne" && exam.nameNe ? "ne" : "en"}
        >
          {name}
        </h3>
        <LanguageChip languages={exam.languages} />
      </div>
      {exam.tagline ? (
        <p className="mt-1.5 line-clamp-2 text-[12.5px] leading-5 text-ink-muted">{exam.tagline}</p>
      ) : null}

      <dl className="mt-4 grid grid-cols-2 gap-2">
        <StatTile label={dict.common.questions} value={stats.questions} />
        <StatTile label={dict.common.topics} value={stats.topics} />
        <StatTile label={dict.exams.notesEyebrow} value={stats.notes} />
        <StatTile label={stats.mockLabel} value={stats.mockValue} />
      </dl>

      <div className="mt-auto pt-4">
        <Link
          href={`/${locale}/exams/${exam.slug}`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-800 underline decoration-brand-700/25 underline-offset-4 transition-colors hover:decoration-brand-700 dark:text-brand-200"
        >
          {dict.exams.openExam}
          <span
            className="transition-transform group-hover:translate-x-0.5"
            aria-hidden="true"
          >
            →
          </span>
        </Link>
      </div>
    </article>
  );
}

/**
 * Bento exam grid: the first exam is a large feature tile, the rest share a 2x2
 * cluster of smaller tiles on wide screens. Falls back to one or two columns on small screens.
 */
export function ExamBentoGrid({
  exams,
  locale,
  dict,
  className,
}: {
  exams: ExamSummaryDto[];
  locale: Locale;
  dict: Dictionary;
  className?: string;
}) {
  return (
    <div className={cn("grid gap-4 sm:grid-cols-2 lg:grid-cols-12", className)}>
      {exams.map((exam, index) =>
        index === 0 ? (
          <FeaturedExamCard
            key={exam.slug}
            exam={exam}
            locale={locale}
            dict={dict}
            index={index}
          />
        ) : (
          <ExamCardTile
            key={exam.slug}
            exam={exam}
            locale={locale}
            dict={dict}
            index={index}
          />
        ),
      )}
    </div>
  );
}
