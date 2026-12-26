import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getDictionary, isLocale } from "@/i18n";
import { getSessionUser } from "@/lib/api";
import { SavedView } from "@/components/saved-view";
import { privatePageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return privatePageMetadata(locale, "Saved questions | Prashnex");
}

export default async function SavedPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);

  const me = await getSessionUser();
  if (!me) {
    redirect(`/${locale}/sign-in?returnTo=${encodeURIComponent(`/${locale}/saved`)}`);
  }

  return <SavedView locale={locale} dict={dict} />;
}
