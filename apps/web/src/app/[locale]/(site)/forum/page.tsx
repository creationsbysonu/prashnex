import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Badge, Button, Card } from "@prashnex/ui";
import { getDictionary, isLocale, t } from "@/i18n";
import { apiGet, getSessionUser } from "@/lib/api";
import { forumDate, forumExamName } from "@/lib/forum";
import type { ForumExamListDto, ForumThreadListDto } from "@/lib/types";
import { JsonLd } from "@/components/json-ld";
import { ExamLogo } from "@/components/graphics/exam-logo";
import { breadcrumbJsonLd, homeBreadcrumb, privatePageMetadata } from "@/lib/seo";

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
    locale === "ne" ? "परीक्षा जिज्ञासा र छलफल फोरम | Prashnex" : "Exam Doubts & Discussion Forum | Prashnex",
  );
}

export default async function ForumPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ exam?: string; page?: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const { exam: examQuery, page: pageQuery } = await searchParams;
  const dict = getDictionary(locale);
  const labels = dict.forum;
  const requestedSlug = typeof examQuery === "string" ? examQuery.trim() : "";
  const user = await getSessionUser();
  if (!user) {
    const returnTo = `/${locale}/forum${
      requestedSlug ? `?exam=${encodeURIComponent(requestedSlug)}` : ""
    }`;
    redirect(`/${locale}/sign-in?returnTo=${encodeURIComponent(returnTo)}`);
  }

  const examData = await apiGet<ForumExamListDto>("/forum/exams");
  const exams = examData?.exams ?? [];
  const dailyLimit = examData?.dailyLimit ?? 3;
  const remainingToday = examData?.remainingToday ?? 0;
  const selectedExam = requestedSlug
    ? exams.find((exam) => exam.slug === requestedSlug)
    : undefined;
  const pageNumber = Math.max(
    1,
    Number.parseInt(typeof pageQuery === "string" ? pageQuery : "1", 10) || 1,
  );
  const threadData = selectedExam
    ? await apiGet<ForumThreadListDto>(
        `/forum/threads?exam=${encodeURIComponent(selectedExam.slug)}&page=${pageNumber}`,
      )
    : null;

  const breadcrumbs = [
    homeBreadcrumb(locale),
    { name: dict.nav.forum, path: "/forum" },
    ...(selectedExam
      ? [{ name: forumExamName(selectedExam, locale), path: `/forum?exam=${selectedExam.slug}` }]
      : []),
  ];
  const totalPages = threadData ? Math.max(1, Math.ceil(threadData.total / threadData.pageSize)) : 1;
  const askHref = selectedExam
    ? `/${locale}/forum/new?exam=${selectedExam.slug}`
    : `/${locale}/forum/new`;
  const canAsk = remainingToday > 0;

  return (
    <div className="page-container py-10 sm:py-14">
      <JsonLd data={breadcrumbJsonLd(locale, breadcrumbs)} />
      <header className="max-w-2xl border-t border-line pt-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="eyebrow">{labels.eyebrow}</p>
          <Link
            href={`/${locale}/forum/my`}
            className="text-xs font-semibold text-brand-800 underline decoration-brand-700/30 underline-offset-4 hover:decoration-brand-700 dark:text-brand-200"
          >
            {labels.myQuestionsTitle} →
          </Link>
        </div>
        <h1 className="mt-3 font-display text-4xl leading-[1.03] tracking-[-0.03em] text-ink sm:text-5xl">
          {labels.title}
        </h1>
        <p className="mt-4 text-sm leading-7 text-ink-muted">{labels.subtitle}</p>
        <p className="mt-3 text-xs font-medium text-ink-muted">
          {canAsk
            ? t(labels.remainingToday, { count: remainingToday })
            : t(labels.limitReachedBody, { count: dailyLimit })}
        </p>
      </header>

      {selectedExam ? (
        <section className="mt-10">
          <div className="flex flex-wrap items-end justify-between gap-4 border-t border-line pt-6">
            <div>
              <Link
                href={`/${locale}/forum`}
                className="text-xs font-semibold text-ink-muted hover:text-ink"
              >
                ← {labels.allExams}
              </Link>
              <h2 className="mt-2 font-display text-2xl leading-tight tracking-[-0.02em] text-ink sm:text-3xl">
                {forumExamName(selectedExam, locale)}
              </h2>
              <p className="mt-1.5 text-xs text-ink-muted">
                {t(labels.threadsCount, { count: threadData?.total ?? selectedExam.threadCount })}
              </p>
            </div>
            {canAsk ? (
              <Link href={askHref} className="shrink-0">
                <Button>{labels.askQuestion}</Button>
              </Link>
            ) : (
              <span className="rounded-md border border-line bg-surface px-3 py-2 text-xs text-ink-muted">
                {labels.limitReachedTitle}
              </span>
            )}
          </div>

          {!threadData ? (
            <Card className="mt-6 p-5">
              <p className="text-sm text-ink-muted">{labels.loadError}</p>
            </Card>
          ) : threadData.threads.length === 0 ? (
            <Card className="mt-6 border-dashed p-8 text-center">
              <p className="font-display text-2xl text-ink">{labels.emptyTitle}</p>
              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-ink-muted">
                {labels.emptyBody}
              </p>
              {canAsk ? (
                <Link href={askHref} className="mt-5 inline-flex">
                  <Button variant="secondary">{labels.askFirst}</Button>
                </Link>
              ) : (
                <p className="mx-auto mt-4 max-w-md text-xs text-ink-muted">
                  {t(labels.limitReachedBody, { count: dailyLimit })}
                </p>
              )}
            </Card>
          ) : (
            <>
              <div className="mt-6 rounded-lg border border-line bg-surface px-5 sm:px-7">
                {threadData.threads.map((thread) => (
                  <article key={thread.id} className="border-t border-line py-5 first:border-t-0">
                    <div className="flex flex-wrap items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-muted">
                      <Badge tone={thread.isSolved ? "success" : "neutral"}>
                        {thread.isSolved ? labels.solved : labels.open}
                      </Badge>
                      {thread.hasImage ? <Badge tone="accent">{labels.hasImage}</Badge> : null}
                      <time dateTime={thread.lastActivityAt}>
                        {t(labels.lastActivity, {
                          date: forumDate(thread.lastActivityAt, locale),
                        })}
                      </time>
                    </div>
                    <h3 className="mt-2 font-display text-xl leading-snug tracking-[-0.015em] text-ink">
                      <Link href={`/${locale}/forum/${thread.id}`} className="hover:underline">
                        {thread.title}
                      </Link>
                    </h3>
                    <p className="mt-2 line-clamp-2 text-sm leading-6 text-ink-muted">
                      {thread.excerpt}
                    </p>
                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-muted">
                      <span>{t(labels.askedBy, { name: thread.author.displayName })}</span>
                      <span>{t(labels.repliesCount, { count: thread.replyCount })}</span>
                      <Link
                        href={`/${locale}/forum/${thread.id}`}
                        className="font-semibold text-brand-800 underline decoration-brand-700/30 underline-offset-4 hover:decoration-brand-700 dark:text-brand-200"
                      >
                        {labels.viewDiscussion}
                      </Link>
                    </div>
                  </article>
                ))}
              </div>

              {totalPages > 1 ? (
                <div className="mt-5 flex items-center justify-between gap-3">
                  {pageNumber > 1 ? (
                    <Link href={`/${locale}/forum?exam=${selectedExam.slug}&page=${pageNumber - 1}`}>
                      <Button size="sm" variant="secondary">
                        ← {labels.previousPage}
                      </Button>
                    </Link>
                  ) : (
                    <span />
                  )}
                  <span className="text-xs text-ink-muted">
                    {t(labels.pageOf, { page: pageNumber, pages: totalPages })}
                  </span>
                  {threadData.hasMore ? (
                    <Link href={`/${locale}/forum?exam=${selectedExam.slug}&page=${pageNumber + 1}`}>
                      <Button size="sm" variant="secondary">
                        {labels.nextPage} →
                      </Button>
                    </Link>
                  ) : (
                    <span />
                  )}
                </div>
              ) : null}
            </>
          )}
        </section>
      ) : (
        <section className="mt-10 border-t border-line pt-6">
          <h2 className="font-display text-2xl leading-tight tracking-[-0.02em] text-ink sm:text-3xl">
            {labels.chooseTitle}
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-7 text-ink-muted">{labels.chooseBody}</p>

          {exams.length === 0 ? (
            <p className="mt-6 text-sm text-ink-muted">{labels.noExams}</p>
          ) : (
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {exams.map((exam) => (
                <Link
                  key={exam.slug}
                  href={`/${locale}/forum?exam=${exam.slug}`}
                  className="group rounded-lg border border-line bg-surface p-5 transition-colors hover:border-brand-600/50"
                >
                  <ExamLogo slug={exam.slug} className="h-12 w-40" />
                  <h3 className="mt-4 font-display text-xl leading-snug tracking-[-0.02em] text-ink">
                    {forumExamName(exam, locale)}
                  </h3>
                  <p className="mt-2 text-xs text-ink-muted">
                    {t(labels.threadsCount, { count: exam.threadCount })}
                  </p>
                  <span className="mt-4 inline-flex text-xs font-semibold text-brand-800 underline decoration-brand-700/30 underline-offset-4 group-hover:decoration-brand-700 dark:text-brand-200">
                    {labels.openExamForum} →
                  </span>
                </Link>
              ))}
            </div>
          )}

          <p className="mt-6 text-xs leading-5 text-ink-muted">
            {t(labels.dailyLimitNote, { count: dailyLimit })} {t(labels.remainingToday, { count: remainingToday })}
          </p>
        </section>
      )}
    </div>
  );
}
