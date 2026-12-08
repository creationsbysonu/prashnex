import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getDictionary, isLocale } from "@/i18n";
import { VocabView } from "@/components/vocab-view";

export default async function VocabPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);

  return (
    <Suspense fallback={<p className="page-container py-12 text-sm text-ink-muted">{dict.vocab.loading}</p>}>
      <VocabView locale={locale} dict={dict} />
    </Suspense>
  );
}
