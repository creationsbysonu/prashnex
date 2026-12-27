import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Card } from "@prashnex/ui";
import { getDictionary, isLocale } from "@/i18n";
import { apiGet, getSessionUser } from "@/lib/api";
import type { DailyExamListDto, DailyQuizDto } from "@/lib/types";
import { DailyQuiz } from "@/components/daily-quiz";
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
    path: "/daily",
    title:
      locale === "ne"
        ? "दैनिक परीक्षा प्रश्न र व्याख्या | Prashnex"
        : "Daily Exam Questions with Explanations | Prashnex",
    description:
      locale === "ne"
        ? "हरेक दिन तपाईंको परीक्षाका तीन नयाँ प्रश्न: एक सजिलो, एक मध्यम र एक कठिन। उत्तर दिनुहोस्, व्याख्या पढ्नुहोस् र साइन इन गरी उत्तर सुरक्षित गर्नुहोस्।"
        : "Answer three fresh daily questions for your exam — one easy, one medium and one hard — with clear explanations. Free for everyone; sign in to save your answers.",
  });
}

export default async function DailyPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ exam?: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const { exam: examQuery } = await searchParams;
  const dict = getDictionary(locale);
  const labels = dict.daily;
  const requestedSlug =
    typeof examQuery === "string" && /^[a-z0-9-]{1,64}$/.test(examQuery) ? examQuery : "";

  const user = await getSessionUser();
  const examData = await apiGet<DailyExamListDto>("/daily/exams");
  const exams = examData?.exams ?? [];
  const personalized = examData?.personalized ?? false;
  const selectedExamSlug = exams.some((exam) => exam.slug === requestedSlug)
    ? requestedSlug
    : exams[0]?.slug ?? "";
  const quiz = selectedExamSlug
    ? await apiGet<DailyQuizDto>(
        `/daily/questions?exam=${encodeURIComponent(selectedExamSlug)}&locale=${locale}`,
      )
    : null;

  return (
    <div className="page-container py-10 sm:py-14">
      <JsonLd
        data={breadcrumbJsonLd(locale, [
          homeBreadcrumb(locale),
          { name: dict.nav.daily, path: "/daily" },
        ])}
      />
      <header className="max-w-2xl border-t border-line pt-8">
        <p className="eyebrow">{labels.eyebrow}</p>
        <h1 className="mt-3 font-display text-4xl leading-[1.03] tracking-[-0.03em] text-ink sm:text-5xl">
          {labels.title}
        </h1>
        <p className="mt-4 text-sm leading-7 text-ink-muted">{labels.subtitle}</p>
      </header>

      {exams.length === 0 ? (
        <Card className="mt-8 max-w-2xl border-dashed p-8 text-center">
          <p className="font-display text-2xl text-ink">{labels.noQuestionsTitle}</p>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-ink-muted">
            {labels.noQuestionsBody}
          </p>
        </Card>
      ) : (
        <div className="max-w-3xl">
          <DailyQuiz
            locale={locale}
            labels={labels}
            exams={exams}
            initialExamSlug={selectedExamSlug}
            quiz={quiz}
            signedIn={Boolean(user)}
            personalized={personalized}
          />
        </div>
      )}
    </div>
  );
}
