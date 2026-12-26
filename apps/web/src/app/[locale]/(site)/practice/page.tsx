import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getDictionary, isLocale } from "@/i18n";
import { PracticeLauncher } from "@/components/practice-launcher";
import { privatePageMetadata } from "@/lib/seo";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return privatePageMetadata(locale, "Practice | Prashnex");
}

export default async function PracticePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);

  return (
    <div className="page-container py-10 sm:py-14">
      <Suspense fallback={<p className="text-sm text-ink-muted">{dict.common.loading}</p>}>
        <PracticeLauncher dict={dict} locale={locale} />
      </Suspense>
    </div>
  );
}
