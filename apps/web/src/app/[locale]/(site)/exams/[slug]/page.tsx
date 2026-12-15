import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, Button, Card } from "@prashnex/ui";
import { getDictionary, isLocale, t } from "@/i18n";
import { apiGet } from "@/lib/api";
import type { ExamDetailDto } from "@/lib/types";
import {
  isNotesFirstExam,
  mockTestsComingSoon,
  studyNoteHref,
  studyNotesForExam,
} from "@/lib/study-notes";
import { ExamGlyph } from "@/components/graphics/exam-glyph";

export const dynamic = "force-dynamic";

export default async function ExamDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);

  const exam = await apiGet<ExamDetailDto>(`/exams/${slug}`);
  if (!exam) notFound();

  const localizedName = locale === "ne" && exam.nameNe ? exam.nameNe : exam.name;
  const notesFirst = isNotesFirstExam(exam.slug);
  const comingSoon = mockTestsComingSoon(exam.slug);
  const notes = studyNotesForExam(exam.slug);

  const subjectName = (slug: string, fallback: string) => {
    const subject = exam.subjects.find((item) => item.slug === slug);
    return subject && locale === "ne" && subject.nameNe ? subject.nameNe : (subject?.name ?? fallback);
  };
  const sectionName = (subjectSlug: string, sectionSlug: string, fallback: string) => {
    const section = exam.subjects
      .find((item) => item.slug === subjectSlug)
      ?.sections.find((item) => item.slug === sectionSlug);
    return section && locale === "ne" && section.nameNe ? section.nameNe : (section?.name ?? fallback);
  };

  return (
    <div className="page-container py-10 sm:py-14">
      <nav aria-label="Breadcrumb" className="text-sm text-ink-muted">
        <Link href={`/${locale}/exams`} className="hover:text-ink">
          {dict.exams.title}
        </Link>
        <span aria-hidden="true" className="px-2">
          /
        </span>
        <span aria-current="page" className="text-ink">
          {localizedName}
        </span>
      </nav>

      <header className="mt-5 grid gap-8 lg:grid-cols-[1.2fr_0.8fr]" data-hero>
        <div>
          <span className="mb-4 grid size-14 place-items-center rounded-2xl border border-white/60 bg-white/35 shadow-[inset_0_1px_0_rgb(255_255_255/0.6)] dark:border-white/10 dark:bg-white/5">
            <ExamGlyph slug={exam.slug} className="size-10" />
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="brand">{dict.nav.exams}</Badge>
            {exam.version ? (
              <Badge tone="neutral">
                {dict.exams.version} {exam.version}
              </Badge>
            ) : null}
            {exam.languages.includes("ne") ? <Badge tone="accent">EN · नेपाली</Badge> : null}
          </div>
          <h1 className="mt-5 text-4xl leading-[1.03] tracking-[-0.04em] text-ink sm:text-5xl" lang={locale === "ne" && exam.nameNe ? "ne" : "en"}>
            {localizedName}
          </h1>
          <p className="mt-2 text-base text-ink-muted">{exam.tagline}</p>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-ink-muted">
            {locale === "ne" && exam.descriptionNe ? exam.descriptionNe : exam.description}
          </p>
          <dl className="mt-6 flex flex-wrap gap-6 text-sm">
            <div>
              <dt className="text-xs uppercase tracking-wide text-ink-muted">
                {dict.common.questions}
              </dt>
              <dd className="mt-0.5 text-xl font-semibold text-ink">{exam.totalQuestions}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-ink-muted">{dict.common.topics}</dt>
              <dd className="mt-0.5 text-xl font-semibold text-ink">{exam.topicCount}</dd>
            </div>
          </dl>
          <div className="mt-7 flex flex-wrap gap-3">
            {notesFirst ? (
              <>
                <a href="#notes">
                  <Button>{dict.exams.studyNotes}</Button>
                </a>
                <Link href={`/${locale}/practice?exam=${exam.slug}`}>
                  <Button variant="secondary">{dict.exams.practiceQuestions}</Button>
                </Link>
              </>
            ) : (
              <>
                <Link href={`/${locale}/practice?exam=${exam.slug}`}>
                  <Button>{dict.exams.practiceNow}</Button>
                </Link>
                <Link href={`/${locale}/practice?exam=${exam.slug}&mode=diagnostic`}>
                  <Button variant="secondary">{dict.landing.how1Title}</Button>
                </Link>
              </>
            )}
          </div>
        </div>

        <Card id="mock-tests" className="h-fit scroll-mt-24 p-6 sm:p-7">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-ink-muted">
            {dict.exams.mockTests}
          </h2>
          {comingSoon ? (
            <div className="mt-3 rounded-2xl border border-dashed border-accent-600/35 bg-accent-50/40 p-4 dark:bg-accent-900/10">
              <Badge tone="accent">{dict.exams.mockComingSoon}</Badge>
              <p className="mt-2.5 text-sm font-semibold text-ink">{dict.exams.mockComingSoonTitle}</p>
              <p className="mt-1 text-xs leading-5 text-ink-muted">{dict.exams.mockComingSoonBody}</p>
              <a
                href="#notes"
                className="mt-3 inline-flex text-xs font-semibold text-accent-800 hover:text-accent-900 dark:text-accent-200"
              >
                {dict.exams.studyNotes} →
              </a>
            </div>
          ) : exam.templates.length === 0 ? (
            <p className="mt-3 text-sm text-ink-muted">{dict.exams.noTemplates}</p>
          ) : (
            <ul className="mt-3 space-y-3">
              {exam.templates.map((template) => (
                <li key={template.slug} className="rounded-2xl border border-line/60 bg-white/25 p-4 dark:bg-white/5">
                  <p className="text-sm font-semibold text-ink">{template.name}</p>
                  <p className="mt-1 text-xs text-ink-muted">
                    {t(dict.exams.mockMeta, {
                      count: template.questionCount,
                      minutes: template.durationMinutes,
                    })}
                  </p>
                  <Link
                    href={`/${locale}/practice?exam=${exam.slug}&mode=mock&template=${template.slug}`}
                    className="mt-2 inline-flex text-xs font-semibold text-brand-700 hover:text-brand-900"
                  >
                    {dict.common.startPractice} →
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-4 border-t border-line pt-3 text-xs leading-5 text-ink-muted">
            {dict.exams.integrityNote}
          </p>
        </Card>
      </header>

      {notesFirst && notes.length > 0 ? (
        <section id="notes" className="mt-14 scroll-mt-24" data-reveal>
          <div className="grid gap-4 lg:grid-cols-[0.9fr_1.1fr] lg:items-end">
            <div>
              <p className="eyebrow">{dict.exams.notesEyebrow}</p>
              <h2 className="mt-2 font-display text-2xl tracking-[-0.02em] text-ink">
                {dict.exams.studyNotes}
              </h2>
            </div>
            <p className="max-w-xl text-sm leading-7 text-ink-muted lg:justify-self-end">
              {dict.exams.notesBody}
            </p>
          </div>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {notes.map((note) => {
              const noteSection = note.sectionSlugs[0] ?? "";
              return (
                <Card key={note.slug} className="flex h-full flex-col p-5 sm:p-6">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[10.5px] font-semibold uppercase tracking-[0.13em] text-accent-700 dark:text-accent-300">
                        {subjectName(note.subjectSlug, note.subjectSlug)} ·{" "}
                        {sectionName(note.subjectSlug, noteSection, noteSection)}
                      </p>
                      <h3 className="mt-1.5 font-display text-xl leading-tight tracking-[-0.02em] text-ink">
                        {note.title}
                      </h3>
                    </div>
                    <span className="shrink-0 rounded-full border border-line/70 bg-white/45 px-2.5 py-1 text-[10px] font-bold tracking-[0.12em] text-ink-muted dark:bg-white/5">
                      PDF
                    </span>
                  </div>
                  <p className="mt-2.5 text-[13px] leading-6 text-ink-muted">{note.description}</p>
                  <a
                    href={studyNoteHref(note)}
                    download
                    className="mt-auto inline-flex w-fit items-center gap-1.5 border-t border-line/60 pt-4 text-xs font-semibold text-brand-800 transition-colors hover:text-brand-950 dark:text-brand-200"
                  >
                    {dict.exams.downloadPdf}
                    <span aria-hidden="true">↓</span>
                  </a>
                </Card>
              );
            })}
          </div>
        </section>
      ) : null}

      <section className="mt-14" data-reveal>
        <h2 className="font-display text-2xl tracking-[-0.02em] text-ink">{dict.exams.syllabus}</h2>
        <div className="mt-5 space-y-3">
          {exam.subjects.map((subject) => (
            <details key={subject.slug} className="group rounded-2xl border border-white/55 bg-white/25 dark:border-white/10 dark:bg-white/5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3.5">
                <span className="text-sm font-semibold text-ink" lang={locale === "ne" && subject.nameNe ? "ne" : "en"}>
                  {locale === "ne" && subject.nameNe ? subject.nameNe : subject.name}
                </span>
                <span className="text-xs text-ink-muted group-open:hidden">
                  {subject.sections.reduce((sum, section) => sum + section.topics.length, 0)}{" "}
                  {dict.common.topics}
                </span>
                <span className="hidden text-xs text-ink-muted group-open:inline">−</span>
              </summary>
              <div className="border-t border-line px-4 py-3">
                {subject.sections.map((section) => {
                  const sectionNotes = notes.filter(
                    (note) =>
                      note.subjectSlug === subject.slug && note.sectionSlugs.includes(section.slug),
                  );
                  return (
                  <div key={section.slug} className="py-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                        {locale === "ne" && section.nameNe ? section.nameNe : section.name}
                      </p>
                      {sectionNotes.length > 0 ? (
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[10.5px] font-semibold uppercase tracking-wide text-ink-muted">
                            {dict.exams.notesForSection}:
                          </span>
                          {sectionNotes.map((note) => (
                            <a
                              key={note.slug}
                              href={studyNoteHref(note)}
                              download
                              className="inline-flex items-center gap-1 rounded-full border border-line/70 px-2.5 py-1 text-[10.5px] font-semibold text-brand-800 transition-colors hover:bg-white/45 dark:text-brand-200 dark:hover:bg-white/5"
                            >
                              {note.title} PDF ↓
                            </a>
                          ))}
                        </div>
                      ) : null}
                    </div>
                    <ul className="mt-2 divide-y divide-line/70">
                      {section.topics.map((topic) => (
                        <li key={topic.id} className="flex items-center justify-between gap-3 py-2.5">
                          <div>
                            <p className="text-sm text-ink" lang={locale === "ne" && topic.nameNe ? "ne" : "en"}>
                              {locale === "ne" && topic.nameNe ? topic.nameNe : topic.name}
                            </p>
                            <p className="text-xs text-ink-muted">
                              {topic.questionCount > 0
                                ? t(dict.exams.questionsCount, { count: topic.questionCount })
                                : dict.exams.noQuestions}
                            </p>
                          </div>
                          {topic.questionCount > 0 ? (
                            <Link
                              href={`/${locale}/practice?exam=${exam.slug}&mode=topic&topic=${topic.id}`}
                              className="shrink-0 rounded-full border border-line/60 px-3 py-1.5 text-xs font-semibold text-brand-800 transition-colors hover:bg-white/45 dark:hover:bg-white/5"
                            >
                              {dict.exams.topicPractice}
                            </Link>
                          ) : null}
                        </li>
                      ))}
                    </ul>
                  </div>
                  );
                })}
              </div>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
