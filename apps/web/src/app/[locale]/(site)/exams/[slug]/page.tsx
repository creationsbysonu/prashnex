import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Button, Card } from "@prashnex/ui";
import { getDictionary, isLocale, t } from "@/i18n";
import { apiGet } from "@/lib/api";
import type { ExamDetailDto } from "@/lib/types";
import {
  extraStudyNotesForExam,
  isNotesFirstExam,
  mockTestsComingSoon,
  studyNotesForSection,
  studyNotesForExam,
  studyNotesForSubject,
  sortByExamOrder,
  toClientStudyNote,
} from "@/lib/study-notes";
import { ExamLogo } from "@/components/graphics/exam-logo";
import { ExamTabs, type ExamTabItem } from "@/components/exam-tabs";
import { JsonLd } from "@/components/json-ld";
import { breadcrumbJsonLd, homeBreadcrumb, pageMetadata } from "@/lib/seo";
import { NotesLibrary, type NotesLibraryLabels } from "@/components/notes-library";
import {
  TopicStudy,
  type StudySubjectGroup,
  type StudyTopicItem,
  type TopicStudyLabels,
} from "@/components/topic-study";
import { extraStudyTopicsForExam, fallbackStudyGuide, studyGuideFor } from "@/lib/study-guides";
import type { ExtraStudyTopic } from "@/lib/study-guides";
import type { StudyNote, StudyNoteCategory } from "@/lib/study-notes";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isLocale(locale)) return {};
  const exam = await apiGet<ExamDetailDto>(`/exams/${slug}`);
  if (!exam) return { title: { absolute: "Exam not found | Prashnex" }, robots: { index: false } };
  const name = locale === "ne" && exam.nameNe ? exam.nameNe : exam.name;
  return pageMetadata({
    locale,
    path: `/exams/${slug}`,
    title:
      locale === "ne"
        ? `${name} मोक टेस्ट र नोट्स | Prashnex`
        : `${exam.name} Mock Tests & Notes | Prashnex`,
    description:
      locale === "ne"
        ? `${name} तयारी: ${exam.totalQuestions} अभ्यास प्रश्न, ${exam.topicCount} विषय, अध्ययन नोट्स र समयबद्ध मोक परीक्षा। व्याख्या र स्रोतसहित, बिटामा निःशुल्क।`
        : `${exam.name} preparation for Nepal: ${exam.totalQuestions} practice questions across ${exam.topicCount} topics, study notes and timed mock tests with answers. Free during beta.`,
  });
}

export default async function ExamDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; slug: string }>;
  searchParams?: Promise<{ study?: string | string[] | undefined }>;
}) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);
  const studyParam = (await searchParams)?.study;
  const requestedStudy = typeof studyParam === "string" ? studyParam : studyParam?.[0];

  const [exam, noticeData, examListData] = await Promise.all([
    apiGet<ExamDetailDto>(`/exams/${slug}`),
    apiGet<{ notices: Array<{ id: string; title: string; category: string; publishedAt: string | null; createdAt: string }> }>("/notices"),
    apiGet<{ exams: Array<{ slug: string; name: string; nameNe: string | null }> }>("/exams"),
  ]);
  if (!exam) notFound();
  const relatedExams = sortByExamOrder(
    (examListData?.exams ?? []).filter((entry) => entry.slug !== exam.slug),
  ).slice(0, 4);
  const notesAvailableCount =
    studyNotesForExam(exam.slug).length + (exam.notes?.length ?? 0);
  const examUpdates = (noticeData?.notices ?? []).slice(0, 3);
  const recentUploads = [...(exam.notes ?? [])]
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
    .slice(0, 4);

  const localizedName = locale === "ne" && exam.nameNe ? exam.nameNe : exam.name;
  const notesFirst = isNotesFirstExam(exam.slug);
  const comingSoon = mockTestsComingSoon(exam.slug);
  // Show each note only once: a note placed on several sections stays in the first one.
  const seenNotes = new Set<string>();
  const takeOnce = (note: StudyNote): boolean => {
    if (seenNotes.has(note.slug)) return false;
    seenNotes.add(note.slug);
    return true;
  };
  const noteSubjects = exam.subjects.map((subject) => ({
    slug: subject.slug,
    name: locale === "ne" && subject.nameNe ? subject.nameNe : subject.name,
    notes: studyNotesForSubject(exam.slug, subject.slug)
      .filter(takeOnce)
      .map(toClientStudyNote),
    sections: subject.sections.map((section) => ({
      slug: section.slug,
      name: locale === "ne" && section.nameNe ? section.nameNe : section.name,
      notes: studyNotesForSection(exam.slug, subject.slug, section.slug)
        .filter(takeOnce)
        .map(toClientStudyNote),
    })),
  }));
  const sectionNoteCounts = new Map<string, number>();
  for (const subject of noteSubjects) {
    for (const section of subject.sections) {
      sectionNoteCounts.set(`${subject.slug}:${section.slug}`, section.notes.length);
    }
  }
  const adminCategories: StudyNoteCategory[] = [
    "notes",
    "revision",
    "syllabus",
    "question-bank",
    "past-papers",
    "guide",
  ];
  const adminNotes = (exam.notes ?? []).map((note) => ({
    id: note.id,
    subjectSlug: note.subjectSlug,
    sectionSlug: note.sectionSlug,
    client: {
      slug: `admin-${note.id}`,
      title: note.title,
      description: note.description ?? `Study material uploaded for ${localizedName}.`,
      fileName: note.fileName,
      category: adminCategories.includes(note.category as StudyNoteCategory)
        ? (note.category as StudyNoteCategory)
        : "notes",
      href: note.url,
      downloadHref: `${note.url}?download=${encodeURIComponent(note.fileName)}`,
    },
  }));
  const extraAdminNotes: typeof adminNotes[number]["client"][] = [];
  for (const note of adminNotes) {
    if (note.subjectSlug && note.sectionSlug) {
      const subject = noteSubjects.find((entry) => entry.slug === note.subjectSlug);
      const section = subject?.sections.find((entry) => entry.slug === note.sectionSlug);
      if (section) {
        section.notes.push(note.client);
        continue;
      }
    }
    if (note.subjectSlug) {
      const subject = noteSubjects.find((entry) => entry.slug === note.subjectSlug);
      if (subject) {
        subject.notes.push(note.client);
        continue;
      }
    }
    extraAdminNotes.push(note.client);
  }
  const extraNotes = [
    ...extraStudyNotesForExam(exam.slug)
      .filter(takeOnce)
      .map(toClientStudyNote),
    ...extraAdminNotes,
  ];

  const practiceTopics = exam.subjects
    .map((subject) => ({
      slug: subject.slug,
      name: locale === "ne" && subject.nameNe ? subject.nameNe : subject.name,
      topics: subject.sections
        .flatMap((section) => section.topics)
        .filter((topic) => topic.questionCount > 0)
        .map((topic) => ({
          id: topic.id,
          name: locale === "ne" && topic.nameNe ? topic.nameNe : topic.name,
          questionCount: topic.questionCount,
        })),
    }))
    .filter((subject) => subject.topics.length > 0);
  const hasTopicPractice = practiceTopics.length > 0;

  const extraStudyBySubject = new Map<string, ExtraStudyTopic[]>();
  for (const extra of extraStudyTopicsForExam(exam.slug)) {
    const list = extraStudyBySubject.get(extra.subjectSlug) ?? [];
    list.push(extra);
    extraStudyBySubject.set(extra.subjectSlug, list);
  }
  const studySubjects: StudySubjectGroup[] = [];
  for (const subject of exam.subjects) {
    const subjectName = locale === "ne" && subject.nameNe ? subject.nameNe : subject.name;
    const topics: StudyTopicItem[] = subject.sections.flatMap((section) =>
      section.topics.map((topic) => {
        const topicName = locale === "ne" && topic.nameNe ? topic.nameNe : topic.name;
        return {
          slug: topic.slug,
          id: topic.id,
          name: topicName,
          subjectSlug: subject.slug,
          subjectName,
          sectionName: locale === "ne" && section.nameNe ? section.nameNe : section.name,
          questionCount: topic.questionCount,
          guide: studyGuideFor(exam.slug, topic.slug) ?? fallbackStudyGuide(topicName, subjectName),
        };
      }),
    );
    if (topics.length === 0) {
      for (const extra of extraStudyBySubject.get(subject.slug) ?? []) {
        topics.push({
          slug: extra.slug,
          id: null,
          name: extra.name,
          subjectSlug: subject.slug,
          subjectName,
          sectionName: null,
          questionCount: 0,
          guide: studyGuideFor(exam.slug, extra.slug) ?? fallbackStudyGuide(extra.name, subjectName),
        });
      }
    }
    if (topics.length > 0) studySubjects.push({ slug: subject.slug, name: subjectName, topics });
  }
  const studyTopicCount = studySubjects.reduce((sum, subject) => sum + subject.topics.length, 0);
  const studyLabels: TopicStudyLabels = {
    title: dict.exams.studyTitle,
    body: dict.exams.studyBody,
    topicsCount: dict.exams.studyTopicsCount,
    search: dict.exams.studySearch,
    searchNone: dict.exams.studySearchNone,
    overview: dict.exams.studyOverview,
    keyPoints: dict.exams.studyKeyPoints,
    tip: dict.exams.studyTip,
    practice: dict.exams.studyPractice,
    questionsCount: dict.exams.studyQuestionsCount,
    noQuestions: dict.exams.studyNoQuestions,
    previous: dict.exams.studyPrev,
    next: dict.exams.studyNext,
    topicOf: dict.exams.studyTopicOf,
  };

  const noteLabels: NotesLibraryLabels = {
    eyebrow: dict.exams.notesEyebrow,
    title: dict.exams.notesTitle,
    hint: dict.exams.notesFocusHint,
    notesCount: dict.exams.notesCount,
    readNote: dict.exams.readNote,
    downloadPdf: dict.exams.downloadPdf,
    officialSource: dict.exams.officialSource,
    moreOptions: dict.exams.moreOptions,
    openInNewTab: dict.exams.openInNewTab,
    copyLink: dict.exams.copyLink,
    linkCopied: dict.exams.linkCopied,
    closeViewer: dict.exams.closeViewer,
    close: dict.common.close,
    fullscreen: dict.exams.fullscreen,
    exitFullscreen: dict.exams.exitFullscreen,
    comingSoon: dict.exams.mockComingSoon,
    comingSoonNotes: dict.exams.comingSoonNotes,
    moreMaterials: dict.exams.moreMaterials,
    viewerHint: dict.exams.viewerHint,
    loading: dict.common.loading,
    categories: {
      notes: dict.exams.categoryNotes,
      revision: dict.exams.categoryRevision,
      syllabus: dict.exams.categorySyllabus,
      "question-bank": dict.exams.categoryQuestionBank,
      "past-papers": dict.exams.categoryPastPapers,
      guide: dict.exams.categoryGuide,
    },
  };

  const glanceStats: Array<{ label: string; value: string | number; tone?: "brand" }> = [
    { label: dict.common.questions, value: exam.totalQuestions, tone: "brand" },
    { label: dict.common.topics, value: exam.topicCount },
    { label: dict.exams.notesEyebrow, value: notesAvailableCount },
    {
      label: dict.exams.mockTests,
      value: comingSoon ? dict.exams.mockComingSoon : exam.templates.length,
    },
  ];

  const mockPanel = (
    <div className="rounded-lg border border-line bg-surface p-5 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-line/60 pb-4">
        <h2 className="font-display text-2xl tracking-[-0.02em] text-ink">
          {dict.exams.mockTests}
        </h2>
        {!comingSoon && exam.templates.length > 0 ? (
          <p className="text-[11px] text-ink-muted">
            {t(dict.exams.mockCount, { count: exam.templates.length })}
          </p>
        ) : null}
      </div>
      {comingSoon ? (
        <div className="mt-4">
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-accent-700 dark:text-accent-300">
            {dict.exams.mockComingSoon}
          </p>
          <p className="mt-2 text-sm font-semibold text-ink">
            {dict.exams.mockComingSoonTitle}
          </p>
          <p className="mt-1 text-xs leading-5 text-ink-muted">
            {dict.exams.mockComingSoonBody}
          </p>
          <a
            href="#notes"
            className="mt-3 inline-flex text-xs font-semibold text-brand-800 underline decoration-brand-700/25 underline-offset-4 hover:decoration-brand-700 dark:text-brand-200"
          >
            {dict.exams.studyNotes} →
          </a>
        </div>
      ) : exam.templates.length === 0 ? (
        <p className="mt-4 text-sm text-ink-muted">{dict.exams.noTemplates}</p>
      ) : (
        <ul className="mt-2 divide-y divide-line/70">
          {exam.templates.map((template) => (
            <li key={template.slug} className="py-3">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <p className="text-sm font-semibold text-ink">{template.name}</p>
                <p className="text-[11px] text-ink-muted">
                  {t(dict.exams.mockMeta, {
                    count: template.questionCount,
                    minutes: template.durationMinutes,
                  })}
                </p>
              </div>
              <Link
                href={`/${locale}/practice?exam=${exam.slug}&mode=mock&template=${template.slug}`}
                className="mt-1.5 inline-flex text-xs font-semibold text-brand-800 underline decoration-brand-700/25 underline-offset-4 hover:decoration-brand-700 dark:text-brand-200"
              >
                {dict.common.startPractice} →
              </Link>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-4 border-t border-line pt-3 text-[11px] leading-5 text-ink-muted">
        {dict.exams.integrityNote}
      </p>
    </div>
  );

  const notesPanel = (
    <div className="space-y-6">
      {recentUploads.length > 0 ? (
        <div className="rounded-lg border border-line bg-surface p-5 sm:p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-line/60 pb-3">
            <h2 className="font-display text-xl tracking-[-0.02em] text-ink">
              {dict.exams.recentUploads}
            </h2>
            <Link
              href={`/${locale}/notices`}
              className="text-xs font-semibold text-brand-800 underline decoration-brand-700/25 underline-offset-4 hover:decoration-brand-700 dark:text-brand-200"
            >
              {dict.exams.viewUpdates} →
            </Link>
          </div>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {recentUploads.map((note) => (
              <li key={note.id} className="text-xs leading-5">
                <a
                  href={note.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-ink underline decoration-line underline-offset-2 hover:decoration-brand-700"
                >
                  {note.title}
                </a>
                <span className="text-ink-muted">
                  {" · "}
                  {new Date(note.createdAt).toLocaleDateString(
                    locale === "ne" ? "ne-NP" : "en-US",
                    { month: "short", day: "numeric" },
                  )}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {noteSubjects.length > 0 ? (
        <NotesLibrary subjects={noteSubjects} extras={extraNotes} labels={noteLabels} />
      ) : (
        <div className="rounded-lg border border-dashed border-line bg-surface p-6 text-sm text-ink-muted">
          {dict.exams.comingSoonNotes}
        </div>
      )}
    </div>
  );

  const practicePanel = (
    <div className="grid gap-4 lg:grid-cols-[1.02fr_0.98fr] lg:items-start">
      <div className="rounded-lg border border-line bg-surface p-5 sm:p-6">
        <h2 className="font-display text-2xl tracking-[-0.02em] text-ink">
          {dict.exams.practiceTitle}
        </h2>
        <p className="mt-2 text-sm leading-6 text-ink-muted">{dict.exams.practiceBody}</p>
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <Link
            href={`/${locale}/practice?exam=${exam.slug}`}
            className="group flex flex-col rounded-xl border border-brand-800 bg-brand-800 p-4 text-white transition-colors hover:border-brand-700 hover:bg-brand-700"
          >
            <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-white/70">
              {dict.exams.practiceQuestions}
            </span>
            <span className="mt-1.5 font-display text-lg leading-snug">
              {t(dict.exams.practiceAll, { count: exam.totalQuestions })}
            </span>
            <span className="mt-1 text-xs leading-5 text-white/75">
              {dict.exams.practiceAllBody}
            </span>
            <span
              className="mt-auto pt-4 text-xs font-semibold transition-transform group-hover:translate-x-0.5"
              aria-hidden="true"
            >
              →
            </span>
          </Link>
          <Link
            href={`/${locale}/daily?exam=${exam.slug}`}
            className="group flex flex-col rounded-xl border border-line bg-page/55 p-4 transition-colors hover:border-brand-600/50"
          >
            <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-muted">
              {dict.nav.daily}
            </span>
            <span className="mt-1.5 font-display text-lg leading-snug text-ink">
              {dict.exams.practiceDaily}
            </span>
            <span className="mt-1 text-xs leading-5 text-ink-muted">
              {dict.exams.practiceDailyBody}
            </span>
            <span
              className="mt-auto pt-4 text-xs font-semibold text-brand-800 transition-transform group-hover:translate-x-0.5 dark:text-brand-200"
              aria-hidden="true"
            >
              →
            </span>
          </Link>
        </div>
      </div>

      <div className="rounded-lg border border-line bg-surface p-5 sm:p-6">
        <h2 className="font-display text-2xl tracking-[-0.02em] text-ink">
          {dict.exams.practiceTopicTitle}
        </h2>
        <p className="mt-2 text-sm leading-6 text-ink-muted">
          {dict.exams.practiceTopicBody}
        </p>
        {hasTopicPractice ? (
          <div className="mt-4 space-y-4">
            {practiceTopics.map((subject) => (
              <div key={subject.slug}>
                <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-muted">
                  {subject.name}
                </p>
                <ul className="mt-2 divide-y divide-line/70 border-t border-line/50">
                  {subject.topics.map((topic) => (
                    <li key={topic.id} className="flex items-center justify-between gap-3 py-2.5">
                      <span className="min-w-0 text-sm text-ink">{topic.name}</span>
                      <span className="flex shrink-0 items-center gap-3">
                        <span className="text-[11px] tabular-nums text-ink-muted">
                          {topic.questionCount} {dict.common.questions}
                        </span>
                        <Link
                          href={`/${locale}/practice?exam=${exam.slug}&mode=topic&topic=${topic.id}`}
                          className="text-xs font-semibold text-brand-800 underline decoration-brand-700/25 underline-offset-4 hover:decoration-brand-700 dark:text-brand-200"
                        >
                          {dict.exams.topicPractice} →
                        </Link>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-3 text-sm text-ink-muted">{dict.exams.practiceNone}</p>
        )}
      </div>
    </div>
  );

  const studyPanel =
    studySubjects.length > 0 ? (
      <TopicStudy
        subjects={studySubjects}
        labels={studyLabels}
        locale={locale}
        examSlug={exam.slug}
        initialSlug={requestedStudy}
      />
    ) : (
      <div className="rounded-lg border border-dashed border-line bg-surface p-6 text-sm text-ink-muted">
        {dict.exams.studyNoTopics}
      </div>
    );

  const syllabusPanel = (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-line pb-3">
        <h2 className="font-display text-2xl tracking-[-0.02em] text-ink">
          {dict.exams.syllabus}
        </h2>
        <p className="max-w-xl text-[11px] leading-5 text-ink-muted">
          {dict.exams.syllabusBody}
        </p>
      </div>
      <div className="mt-5 space-y-3">
        {exam.subjects.map((subject) => (
          <details
            key={subject.slug}
            className="group rounded-md border border-line bg-surface"
          >
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3.5">
              <span
                className="text-sm font-semibold text-ink"
                lang={locale === "ne" && subject.nameNe ? "ne" : "en"}
              >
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
                const sectionNoteCount = sectionNoteCounts.get(`${subject.slug}:${section.slug}`) ?? 0;
                return (
                  <div key={section.slug} className="py-2 first:pt-0 last:pb-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-semibold uppercase tracking-[0.08em] text-ink-muted">
                        {locale === "ne" && section.nameNe ? section.nameNe : section.name}
                      </p>
                      {sectionNoteCount > 0 ? (
                        <a
                          href="#notes"
                          className="text-[11px] font-semibold text-brand-800 underline decoration-brand-700/25 underline-offset-4 hover:decoration-brand-700 dark:text-brand-200"
                        >
                          {dict.exams.notesForSection} · {sectionNoteCount}
                        </a>
                      ) : (
                        <span className="text-[11px] italic text-ink-muted">
                          {dict.exams.mockComingSoon}
                        </span>
                      )}
                    </div>
                    <ul className="mt-2 divide-y divide-line/70">
                      {section.topics.map((topic) => (
                        <li key={topic.id} className="flex items-center justify-between gap-3 py-2.5">
                          <div>
                            <p
                              className="text-sm text-ink"
                              lang={locale === "ne" && topic.nameNe ? "ne" : "en"}
                            >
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
                              className="shrink-0 text-xs font-semibold text-brand-800 underline decoration-brand-700/25 underline-offset-4 hover:decoration-brand-700 dark:text-brand-200"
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
    </div>
  );

  const updatesPanel = (
    <div className="rounded-lg border border-line bg-surface p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line/60 pb-3">
        <div>
          <h2 className="font-display text-2xl tracking-[-0.02em] text-ink">
            {dict.exams.updatesTitle}
          </h2>
          <p className="mt-1 text-xs leading-5 text-ink-muted">{dict.exams.updatesBody}</p>
        </div>
        <Link
          href={`/${locale}/notices`}
          className="text-xs font-semibold text-brand-800 underline decoration-brand-700/25 underline-offset-4 hover:decoration-brand-700 dark:text-brand-200"
        >
          {dict.exams.viewUpdates} →
        </Link>
      </div>
      {examUpdates.length === 0 ? (
        <p className="mt-3 text-sm text-ink-muted">{dict.exams.updatesNone}</p>
      ) : (
        <ul className="mt-2 divide-y divide-line/70">
          {examUpdates.map((update) => (
            <li key={update.id} className="py-3">
              <Link
                href={`/${locale}/notices`}
                className="text-sm font-semibold text-ink underline decoration-line underline-offset-2 hover:decoration-brand-700"
              >
                {update.title}
              </Link>
              <p className="mt-1 text-[11px] text-ink-muted">
                {new Date(update.publishedAt ?? update.createdAt).toLocaleDateString(
                  locale === "ne" ? "ne-NP" : "en-US",
                  { month: "short", day: "numeric", year: "numeric" },
                )}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );

  const doubtsPanel = (
    <div className="max-w-2xl rounded-lg border border-line bg-surface p-6 sm:p-8">
      <span
        aria-hidden="true"
        className="flex size-11 items-center justify-center rounded-xl border border-line bg-page/60 text-brand-800 dark:text-brand-200"
      >
        <svg
          viewBox="0 0 20 20"
          className="size-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M4 5.5A1.5 1.5 0 0 1 5.5 4h9A1.5 1.5 0 0 1 16 5.5v6a1.5 1.5 0 0 1-1.5 1.5H9l-3.5 3v-3H5.5A1.5 1.5 0 0 1 4 11.5v-6Z" />
          <path d="M7.5 8h5M7.5 10.5h3" />
        </svg>
      </span>
      <h2 className="mt-4 font-display text-2xl tracking-[-0.02em] text-ink">
        {dict.exams.doubtsTitle}
      </h2>
      <p className="mt-2 text-sm leading-7 text-ink-muted">{dict.exams.doubtsBody}</p>
      <div className="mt-5">
        <Link href={`/${locale}/forum?exam=${exam.slug}`}>
          <Button>{dict.exams.doubtsCta}</Button>
        </Link>
      </div>
    </div>
  );

  const tabs: ExamTabItem[] = [
    {
      id: "mock-tests",
      label: dict.exams.tabMock,
      icon: "mock",
      badge: !comingSoon && exam.templates.length > 0 ? String(exam.templates.length) : undefined,
      panel: mockPanel,
    },
    {
      id: "study",
      label: dict.exams.tabStudy,
      icon: "study",
      badge: studyTopicCount > 0 ? String(studyTopicCount) : undefined,
      panel: studyPanel,
    },
    {
      id: "notes",
      label: dict.exams.tabNotes,
      icon: "notes",
      badge: String(notesAvailableCount),
      panel: notesPanel,
    },
    {
      id: "practice",
      label: dict.exams.tabPractice,
      icon: "practice",
      badge: String(exam.totalQuestions),
      panel: practicePanel,
    },
    {
      id: "syllabus",
      label: dict.exams.tabSyllabus,
      icon: "syllabus",
      badge: String(exam.topicCount),
      panel: syllabusPanel,
    },
    {
      id: "updates",
      label: dict.exams.tabUpdates,
      icon: "updates",
      badge: examUpdates.length > 0 ? String(examUpdates.length) : undefined,
      panel: updatesPanel,
    },
    {
      id: "doubts",
      label: dict.exams.tabDoubts,
      icon: "doubts",
      panel: doubtsPanel,
    },
  ];

  const afterContent = (
    <>
      <section className="mt-14 max-w-3xl border-t border-line pt-8">
        <h2 className="font-display text-2xl tracking-[-0.02em] text-ink">
          {locale === "ne" ? "तयारीबारे छोटो जानकारी" : "Preparation at a glance"}
        </h2>
        <p className="mt-3 text-sm leading-7 text-ink-muted">
          {locale === "ne"
            ? `${localizedName} तयारीका लागि प्रश्नेक्समा ${exam.totalQuestions} अभ्यास प्रश्न, ${exam.topicCount} विषय, ${notesAvailableCount} अध्ययन सामग्री र ${exam.templates.length} मोक परीक्षा उपलब्ध छन्। प्रश्नमा व्याख्या र स्रोत हुन्छन्, र अभ्यासको प्रगति स्वतः सुरक्षित हुन्छ।`
            : `On Prashnex, ${localizedName} preparation includes ${exam.totalQuestions} published practice questions across ${exam.topicCount} topics, ${notesAvailableCount} study resources and ${exam.templates.length} mock tests. Questions include explanations and sources, and your progress saves as you go.`}
        </p>
      </section>

      {relatedExams.length > 0 ? (
        <section className="mt-14 border-t border-line pt-8">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 className="font-display text-2xl tracking-[-0.02em] text-ink">
              {locale === "ne" ? "अन्य परीक्षाहरू" : "Explore other exams"}
            </h2>
            <Link
              href={`/${locale}/notes`}
              className="text-xs font-semibold text-brand-800 underline decoration-brand-700/25 underline-offset-4 hover:decoration-brand-700 dark:text-brand-200"
            >
              {dict.nav.notes} →
            </Link>
          </div>
          <ul className="mt-5 grid gap-3 sm:grid-cols-2">
            {relatedExams.map((entry) => {
              const otherName = locale === "ne" && entry.nameNe ? entry.nameNe : entry.name;
              return (
                <li key={entry.slug}>
                  <Link
                    href={`/${locale}/exams/${entry.slug}`}
                    className="flex items-center justify-between gap-3 rounded-md border border-line bg-surface px-4 py-3 text-sm font-semibold text-ink transition-colors hover:border-brand-600/50 hover:text-brand-800 dark:hover:text-brand-200"
                  >
                    <span>
                      {locale === "ne"
                        ? `${otherName} नोट्स र मोक टेस्ट`
                        : `${otherName} notes and mock tests`}
                    </span>
                    <span aria-hidden="true">→</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}
    </>
  );


  return (
    <div className="page-container py-10 sm:py-14">
      <JsonLd
        data={breadcrumbJsonLd(locale, [
          homeBreadcrumb(locale),
          { name: dict.nav.exams, path: "/exams" },
          { name: localizedName, path: `/exams/${exam.slug}` },
        ])}
      />
      <nav aria-label="Breadcrumb" className="text-xs text-ink-muted">
        <Link href={`/${locale}/exams`} className="underline-offset-4 hover:text-ink hover:underline">
          {dict.exams.title}
        </Link>
        <span aria-hidden="true" className="px-2">
          /
        </span>
        <span aria-current="page" className="text-ink">
          {localizedName}
        </span>
      </nav>

      <header className="mt-6 grid gap-10 border-t border-line pt-8 lg:grid-cols-[1.15fr_0.85fr] lg:gap-14">
        <div>
          <div className="flex items-center gap-4">
            <ExamLogo slug={exam.slug} className="h-14 w-48 sm:w-56" />
            <div className="text-[11px] leading-5 text-ink-muted">
              <p className="font-semibold uppercase tracking-[0.12em]">{dict.nav.exams}</p>
              <p>
                {exam.version ? `${dict.exams.version} ${exam.version}` : ""}
                {exam.version && exam.languages.includes("ne") ? " · " : ""}
                {exam.languages.includes("ne") ? "EN / नेपाली" : ""}
              </p>
            </div>
          </div>

          <h1
            className="mt-6 font-display text-4xl leading-[1.03] tracking-[-0.03em] text-ink sm:text-5xl"
            lang={locale === "ne" && exam.nameNe ? "ne" : "en"}
          >
            {localizedName}
          </h1>
          <p className="mt-3 text-base text-ink-muted">{exam.tagline}</p>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-ink-muted">
            {locale === "ne" && exam.descriptionNe ? exam.descriptionNe : exam.description}
          </p>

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
                <a href="#mock-tests">
                  <Button variant="secondary">{dict.exams.mockTests}</Button>
                </a>
              </>
            )}
            <Link href={`/${locale}/forum?exam=${exam.slug}`}>
              <Button variant="ghost">{dict.forum.askQuestion}</Button>
            </Link>
          </div>
        </div>

        <Card className="h-fit p-5 sm:p-6">
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
            {dict.exams.glanceTitle}
          </p>
          <dl className="mt-4 grid grid-cols-2 gap-2.5">
            {glanceStats.map((stat) => (
              <div
                key={stat.label}
                className={
                  stat.tone === "brand"
                    ? "flex flex-col-reverse justify-end rounded-md border border-brand-200/70 bg-brand-50/80 px-3 py-2.5 dark:border-brand-800 dark:bg-brand-950/40"
                    : "flex flex-col-reverse justify-end rounded-md border border-line/70 bg-page/55 px-3 py-2.5"
                }
              >
                <dt className="mt-0.5 text-[9.5px] font-semibold uppercase tracking-[0.1em] text-ink-muted">
                  {stat.label}
                </dt>
                <dd
                  className={
                    typeof stat.value === "number"
                      ? "font-display text-[26px] leading-none tabular-nums text-ink"
                      : "pt-0.5 text-[11px] font-semibold leading-4 text-ink"
                  }
                >
                  {stat.value}
                </dd>
              </div>
            ))}
          </dl>
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line/70 pt-4 text-[10.5px] text-ink-muted">
            {exam.version ? (
              <span className="rounded-full border border-line bg-page/55 px-2.5 py-1 font-semibold">
                {dict.exams.version} {exam.version}
              </span>
            ) : null}
            <span className="rounded-full border border-line bg-page/55 px-2.5 py-1 font-semibold">
              {exam.languages.includes("ne") ? "EN / नेपाली" : "English"}
            </span>
          </div>
        </Card>
      </header>

      <div className="mt-9">
        <ExamTabs tabs={tabs} label={dict.exams.tabsLabel} after={afterContent} />
      </div>
    </div>
  );
}
