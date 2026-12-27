import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Badge, Button, Card } from "@prashnex/ui";
import { getDictionary, isLocale, t } from "@/i18n";
import { apiGet, getSessionUser } from "@/lib/api";
import { forumDate, forumExamName } from "@/lib/forum";
import type { ForumMyThreadListDto } from "@/lib/types";
import { JsonLd } from "@/components/json-ld";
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
    locale === "ne" ? "मेरा प्रश्नहरू | Prashnex फोरम" : "My questions | Prashnex Forum",
  );
}

export default async function MyForumQuestionsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);
  const labels = dict.forum;
  const user = await getSessionUser();
  if (!user) {
    redirect(
      `/${locale}/sign-in?returnTo=${encodeURIComponent(`/${locale}/forum/my`)}`,
    );
  }
  const data = await apiGet<ForumMyThreadListDto>("/forum/my-threads");
  const threads = data?.threads ?? [];

  return (
    <div className="page-container py-10 sm:py-14">
      <JsonLd
        data={breadcrumbJsonLd(locale, [
          homeBreadcrumb(locale),
          { name: dict.nav.forum, path: "/forum" },
          { name: labels.myQuestionsTitle, path: "/forum/my" },
        ])}
      />
      <header className="max-w-2xl border-t border-line pt-8">
        <Link
          href={`/${locale}/forum`}
          className="block text-xs font-semibold text-ink-muted hover:text-ink"
        >
          ← {labels.backToForum}
        </Link>
        <p className="eyebrow mt-4">{labels.eyebrow}</p>
        <h1 className="mt-3 font-display text-4xl leading-[1.03] tracking-[-0.03em] text-ink sm:text-5xl">
          {labels.myQuestionsTitle}
        </h1>
        <p className="mt-4 text-sm leading-7 text-ink-muted">{labels.myQuestionsSubtitle}</p>
      </header>

      <section className="mt-8 max-w-3xl">
        {threads.length === 0 ? (
          <Card className="border-dashed p-8 text-center">
            <p className="font-display text-2xl text-ink">{labels.myQuestionsEmptyTitle}</p>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-ink-muted">
              {labels.myQuestionsEmptyBody}
            </p>
            <Link href={`/${locale}/forum`} className="mt-5 inline-flex">
              <Button variant="secondary">{labels.chooseTitle}</Button>
            </Link>
          </Card>
        ) : (
          <div className="rounded-lg border border-line bg-surface px-5 sm:px-7">
            {threads.map((thread) => (
              <article key={thread.id} className="border-t border-line py-5 first:border-t-0">
                <div className="flex flex-wrap items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-muted">
                  <Badge tone={thread.isSolved ? "success" : "neutral"}>
                    {thread.isSolved ? labels.solved : labels.open}
                  </Badge>
                  <span>{forumExamName(thread.exam, locale)}</span>
                  {thread.hasImage ? <Badge tone="accent">{labels.hasImage}</Badge> : null}
                </div>
                <h2 className="mt-2 font-display text-xl leading-snug tracking-[-0.015em] text-ink">
                  <Link href={`/${locale}/forum/${thread.id}`} className="hover:underline">
                    {thread.title}
                  </Link>
                </h2>
                <p className="mt-2 line-clamp-2 text-sm leading-6 text-ink-muted">
                  {thread.excerpt}
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-muted">
                  <span>{t(labels.askedOn, { date: forumDate(thread.createdAt, locale) })}</span>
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
        )}
      </section>
    </div>
  );
}
