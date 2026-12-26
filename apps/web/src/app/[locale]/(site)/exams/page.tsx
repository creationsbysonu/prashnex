import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EmptyState } from "@prashnex/ui";
import { getDictionary, isLocale } from "@/i18n";
import { apiGet, demoExams } from "@/lib/api";
import type { ExamSummaryDto } from "@/lib/types";
import { ExamCard } from "@/components/exam-card";
import { JsonLd } from "@/components/json-ld";
import { sortByExamOrder } from "@/lib/study-notes";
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
    path: "/exams",
    title:
      locale === "ne"
        ? "लोकसेवा, NEC, GRE, TOEFL परीक्षा तयारी | Prashnex"
        : "Exam Prep: Loksewa, NEC, GRE, TOEFL | Prashnex",
    description:
      locale === "ne"
        ? "लोकसेवा, कम्प्युटर इन्जिनियरिङ, NEC लाइसेन्स, GRE र TOEFL का नोट्स, अभ्यास प्रश्न र मोक परीक्षा एकै ठाउँमा। हरेक परीक्षामा उपलब्ध सामग्री र संख्या हेर्नुहोस्।"
        : "Compare Loksewa, Computer Engineering, NEC License, GRE and TOEFL preparation. See available notes, questions and mock tests before you start free.",
  });
}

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
      <JsonLd
        data={breadcrumbJsonLd(locale, [
          homeBreadcrumb(locale),
          { name: dict.nav.exams, path: "/exams" },
        ])}
      />
      <div className="max-w-2xl">
        <p className="eyebrow">{dict.nav.exams}</p>
        <h1 className="mt-4 font-display text-4xl leading-[1.04] tracking-[-0.03em] text-ink sm:text-5xl">
          {dict.exams.title}
        </h1>
        <p className="mt-4 text-base leading-7 text-ink-muted">{dict.exams.subtitle}</p>
        <p className="mt-3 text-sm leading-7 text-ink-muted">
          {locale === "ne"
            ? "प्रश्नेक्सले लोकसेवा, कम्प्युटर इन्जिनियरिङ, NEC लाइसेन्स, GRE र TOEFL का लागि नोट्स, अभ्यास प्रश्न र मोक परीक्षा समेट्छ। हरेक परीक्षा कार्डमा उपलब्ध सामग्रीको संख्या स्पष्ट लेखिएको हुन्छ।"
            : "Prashnex covers five exam tracks: Loksewa, Computer Engineering, NEC License, GRE and TOEFL. Each card lists the study notes, questions and mock tests that are ready today, so you can pick an exam and start free."}
        </p>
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
