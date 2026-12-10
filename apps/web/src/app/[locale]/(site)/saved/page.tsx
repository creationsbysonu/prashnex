import { notFound, redirect } from "next/navigation";
import { getDictionary, isLocale } from "@/i18n";
import { getSessionUser } from "@/lib/api";
import { SavedView } from "@/components/saved-view";

export const dynamic = "force-dynamic";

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
