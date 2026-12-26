import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getDictionary, isLocale, t } from "@/i18n";
import { apiGet, demoExams } from "@/lib/api";
import type { ExamSummaryDto, NoticeDto, RecentNoteDto } from "@/lib/types";
import { studyNotesForExam, sortByExamOrder } from "@/lib/study-notes";
import { JsonLd } from "@/components/json-ld";
import { breadcrumbJsonLd, homeBreadcrumb, pageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return pageMetadata({
    locale,
    path: "/notes",
    title:
      locale === "ne"
        ? "लोकसेवा र NEC अध्ययन नोट्स PDF | Prashnex"
        : "Loksewa & NEC Study Notes PDF Free | Prashnex",
    description:
      locale === "ne"
        ? "लोकसेवा, कम्प्युटर इन्जिनियरिङ, NEC लाइसेन्स, GRE र TOEFL का निःशुल्क अध्ययन नोट्स पढ्नुहोस् वा PDF डाउनलोड गर्नुहोस्। नयाँ अपलोड र अद्यावधिक एकै ठाउँमा।"
        : "Free study notes for Loksewa, Computer Engineering, NEC License, GRE and TOEFL. Read online or download PDFs, and see the latest uploads in one place.",
  });
}

function formatDate(value: string, locale: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString(locale === "ne" ? "ne-NP" : "en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export default async function NotesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);

  const [recentData, noticeData, examData] = await Promise.all([
    apiGet<{ notes: RecentNoteDto[] }>("/notes/recent"),
    apiGet<{ notices: NoticeDto[] }>("/notices"),
    apiGet<{ exams: ExamSummaryDto[] }>("/exams"),
  ]);
  const recentNotes = recentData?.notes ?? [];
  const updates = (noticeData?.notices ?? []).slice(0, 5);
  const exams: ExamSummaryDto[] = sortByExamOrder(
    examData?.exams && examData.exams.length > 0
      ? examData.exams
      : demoExams.map((exam) => ({ ...exam, languages: [...exam.languages] })),
  );

  return (
    <div className="page-container py-12 sm:py-16">
      <JsonLd
        data={breadcrumbJsonLd(locale, [
          homeBreadcrumb(locale),
          { name: dict.nav.notes, path: "/notes" },
        ])}
      />
      <div className="max-w-2xl">
        <p className="eyebrow">{dict.notesPage.eyebrow}</p>
        <h1 className="mt-4 font-display text-4xl leading-[1.04] tracking-[-0.03em] text-ink sm:text-5xl">
          {dict.notesPage.title}
        </h1>
        <p className="mt-4 text-base leading-7 text-ink-muted">{dict.notesPage.subtitle}</p>
      </div>

      <section className="mt-9 rounded-lg border border-line bg-surface p-5 sm:p-7">
        <h2 className="font-display text-2xl tracking-[-0.02em] text-ink">
          {dict.notesPage.recentTitle}
        </h2>
        <div className="mt-5 grid gap-8 md:grid-cols-2">
          <div>
            <h3 className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
              {dict.notesPage.uploads}
            </h3>
            {recentNotes.length === 0 ? (
              <p className="mt-2 text-sm text-ink-muted">{dict.notesPage.noUploads}</p>
            ) : (
              <ul className="mt-3 divide-y divide-line/60">
                {recentNotes.map((note) => (
                  <li key={note.id} className="py-3 first:pt-0 last:pb-0">
                    <a
                      href={note.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm font-semibold text-ink underline decoration-line underline-offset-2 hover:decoration-brand-700"
                    >
                      {note.title}
                    </a>
                    <p className="mt-1 text-xs text-ink-muted">
                      {note.examName} · {dict.notesPage.addedOn} {formatDate(note.createdAt, locale)}
                    </p>
                    {note.description ? (
                      <p className="mt-1 text-xs leading-5 text-ink-muted">{note.description}</p>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div>
            <h3 className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
              {dict.notesPage.updates}
            </h3>
            {updates.length === 0 ? (
              <p className="mt-2 text-sm text-ink-muted">{dict.notesPage.noUpdates}</p>
            ) : (
              <ul className="mt-3 divide-y divide-line/60">
                {updates.map((notice) => (
                  <li key={notice.id} className="py-3 first:pt-0 last:pb-0">
                    <Link
                      href={`/${locale}/notices`}
                      className="text-sm font-semibold text-ink underline decoration-line underline-offset-2 hover:decoration-brand-700"
                    >
                      {notice.title}
                    </Link>
                    <p className="mt-1 text-xs text-ink-muted">
                      {formatDate(notice.publishedAt ?? notice.createdAt, locale)}
                    </p>
                    <p className="mt-1 line-clamp-2 text-xs leading-5 text-ink-muted">
                      {notice.body}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>

      <section className="mt-12">
        <div className="border-b border-line pb-3">
          <h2 className="font-display text-2xl tracking-[-0.02em] text-ink">
            {dict.notesPage.byExam}
          </h2>
          <p className="mt-1 text-sm text-ink-muted">{dict.notesPage.byExamBody}</p>
        </div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {exams.map((exam) => {
            const count =
              studyNotesForExam(exam.slug).length + (exam.uploadedNotesCount ?? 0);
            return (
              <Link
                key={exam.slug}
                href={`/${locale}/exams/${exam.slug}#notes`}
                className="block rounded-lg border border-line bg-surface p-5 transition-colors hover:border-brand-600/50"
              >
                <h3 className="font-display text-xl leading-tight tracking-[-0.02em] text-ink">
                  {locale === "ne" && exam.nameNe ? exam.nameNe : exam.name}
                </h3>
                <p className="mt-2 text-xs text-ink-muted">
                  {t(dict.exams.notesAvailable, { count })}
                </p>
                <span className="mt-4 inline-flex text-xs font-semibold text-brand-800 underline decoration-brand-700/25 underline-offset-4 dark:text-brand-200">
                  {dict.notesPage.openNotes} →
                </span>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
