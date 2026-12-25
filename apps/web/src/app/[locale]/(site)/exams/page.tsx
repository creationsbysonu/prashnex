import { notFound } from "next/navigation";
import { EmptyState } from "@prashnex/ui";
import { getDictionary, isLocale } from "@/i18n";
import { apiGet, demoExams } from "@/lib/api";
import type { ExamSummaryDto } from "@/lib/types";
import { ExamCard } from "@/components/exam-card";
import { sortByExamOrder } from "@/lib/study-notes";

export const dynamic = "force-dynamic";

export default async function ExamsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);

  const data = await apiGet<{ exams: ExamSummaryDto[] }>("/exams");
  const exams: ExamSummaryDto[] = sortByExamOrder(
    data?.exams && data.exams.length > 0
      ? data.exams
      : demoExams.map((exam) => ({ ...exam, languages: [...exam.languages] })),
  );

  return (
    <div className="page-container py-12 sm:py-16">
      <div className="max-w-2xl">
        <p className="eyebrow">{dict.nav.exams}</p>
        <h1 className="mt-4 font-display text-4xl leading-[1.04] tracking-[-0.03em] text-ink sm:text-5xl">
          {dict.exams.title}
        </h1>
        <p className="mt-4 text-base leading-7 text-ink-muted">{dict.exams.subtitle}</p>
      </div>

      {exams.length === 0 ? (
        <div className="mt-10">
          <EmptyState title={dict.exams.title} description={dict.exams.empty} />
        </div>
      ) : (
        <div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {exams.map((exam, index) => (
            <ExamCard key={exam.slug} exam={exam} locale={locale} dict={dict} index={index} />
          ))}
        </div>
      )}

      <p className="mt-8 max-w-3xl text-xs leading-6 text-ink-muted">{dict.exams.integrityNote}</p>
    </div>
  );
}
