import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Alert, Button } from "@prashnex/ui";
import { getDictionary, isLocale, t } from "@/i18n";
import { apiGet, getSessionUser } from "@/lib/api";
import type { ForumExamListDto } from "@/lib/types";
import { ForumNewForm } from "@/components/forum/forum-new-form";
import { homeBreadcrumb, breadcrumbJsonLd, privatePageMetadata } from "@/lib/seo";
import { JsonLd } from "@/components/json-ld";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return privatePageMetadata(
    locale,
    locale === "ne" ? "प्रश्न सोध्नुहोस् | Prashnex फोरम" : "Ask a question | Prashnex Forum",
  );
}

export default async function NewForumThreadPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ exam?: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const { exam: examQuery } = await searchParams;
  const initialExam =
    typeof examQuery === "string" && /^[a-z0-9-]{1,64}$/.test(examQuery) ? examQuery : "";
  const dict = getDictionary(locale);
  const labels = dict.forum;
  const returnTo = `/${locale}/forum/new${initialExam ? `?exam=${initialExam}` : ""}`;
  const user = await getSessionUser();
  if (!user) {
    redirect(`/${locale}/sign-in?returnTo=${encodeURIComponent(returnTo)}`);
  }
  const examData = await apiGet<ForumExamListDto>("/forum/exams");
  const exams = examData?.exams ?? [];
  const dailyLimit = examData?.dailyLimit ?? 3;
  const remainingToday = examData?.remainingToday ?? 0;

  return (
    <div className="page-container py-10 sm:py-14">
      <JsonLd
        data={breadcrumbJsonLd(locale, [
          homeBreadcrumb(locale),
          { name: dict.nav.forum, path: "/forum" },
          { name: labels.newTitle, path: "/forum/new" },
        ])}
      />
      <header className="max-w-2xl border-t border-line pt-8">
        <Link
          href={initialExam ? `/${locale}/forum?exam=${initialExam}` : `/${locale}/forum`}
          className="block text-xs font-semibold text-ink-muted hover:text-ink"
        >
          ← {labels.backToForum}
        </Link>
        <p className="eyebrow mt-4">{labels.eyebrow}</p>
        <h1 className="mt-3 font-display text-4xl leading-[1.03] tracking-[-0.03em] text-ink sm:text-5xl">
          {labels.newTitle}
        </h1>
        <p className="mt-4 text-sm leading-7 text-ink-muted">{labels.newSubtitle}</p>
        <p className="mt-3 text-xs font-medium text-ink-muted">
          {t(labels.dailyLimitNote, { count: dailyLimit })}{" "}
          {t(labels.remainingToday, { count: remainingToday })}
        </p>
      </header>

      {remainingToday <= 0 ? (
        <div className="mt-8 max-w-2xl">
          <Alert tone="warning" title={labels.limitReachedTitle}>
            <p>{t(labels.limitReachedBody, { count: dailyLimit })}</p>
            <Link
              href={initialExam ? `/${locale}/forum?exam=${initialExam}` : `/${locale}/forum`}
              className="mt-4 inline-flex"
            >
              <Button variant="secondary" size="sm">
                {labels.backToForum}
              </Button>
            </Link>
          </Alert>
        </div>
      ) : exams.length === 0 ? (
        <p className="mt-8 text-sm text-ink-muted">{labels.noExams}</p>
      ) : (
        <div className="max-w-2xl">
          <ForumNewForm
            locale={locale}
            labels={labels}
            exams={exams}
            initialExam={initialExam}
            remainingToday={remainingToday}
            dailyLimit={dailyLimit}
          />
        </div>
      )}
    </div>
  );
}
