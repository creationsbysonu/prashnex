import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { getDictionary, isLocale } from "@/i18n";
import { apiGet, getSessionUser } from "@/lib/api";
import { forumExamName } from "@/lib/forum";
import type { ForumThreadDto } from "@/lib/types";
import { ForumThreadView } from "@/components/forum/forum-thread-view";
import { JsonLd } from "@/components/json-ld";
import { breadcrumbJsonLd, homeBreadcrumb, privatePageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

const getThread = cache((id: string) => apiGet<ForumThreadDto>(`/forum/threads/${id}`));

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}): Promise<Metadata> {
  const { locale, id } = await params;
  if (!isLocale(locale)) return {};
  const thread = await getThread(id);
  if (!thread) return {};
  const examName = forumExamName(thread.exam, locale);
  return privatePageMetadata(locale, `${thread.title} | ${examName} Forum | Prashnex`);
}

export default async function ForumThreadPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);
  const labels = dict.forum;
  const user = await getSessionUser();
  if (!user) {
    redirect(
      `/${locale}/sign-in?returnTo=${encodeURIComponent(`/${locale}/forum/${id}`)}`,
    );
  }
  const thread = await getThread(id);
  if (!thread) notFound();

  const examName = forumExamName(thread.exam, locale);
  const shortTitle =
    thread.title.length > 48 ? `${thread.title.slice(0, 45).trimEnd()}…` : thread.title;

  return (
    <div className="page-container py-10 sm:py-14">
      <JsonLd
        data={breadcrumbJsonLd(locale, [
          homeBreadcrumb(locale),
          { name: dict.nav.forum, path: "/forum" },
          { name: examName, path: `/forum?exam=${thread.exam.slug}` },
          { name: shortTitle, path: `/forum/${thread.id}` },
        ])}
      />
      <div className="max-w-3xl">
        <Link
          href={`/${locale}/forum?exam=${thread.exam.slug}`}
          className="text-xs font-semibold text-ink-muted hover:text-ink"
        >
          ← {labels.backToForum}
        </Link>
        <div className="mt-4">
          <ForumThreadView
            thread={thread}
            locale={locale}
            labels={labels}
            signedIn={Boolean(user)}
          />
        </div>
      </div>
    </div>
  );
}
