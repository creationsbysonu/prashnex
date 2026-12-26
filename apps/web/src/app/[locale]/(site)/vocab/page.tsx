import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getDictionary, isLocale } from "@/i18n";
import { VocabView } from "@/components/vocab-view";
import { JsonLd } from "@/components/json-ld";
import { breadcrumbJsonLd, homeBreadcrumb, pageMetadata } from "@/lib/seo";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return pageMetadata({
    locale,
    path: "/vocab",
    title:
      locale === "ne"
        ? "GRE र TOEFL शब्दावली अभ्यास | Prashnex"
        : "GRE & TOEFL Vocabulary Practice | Prashnex",
    description:
      locale === "ne"
        ? "GRE र TOEFL का महत्त्वपूर्ण शब्द फ्ल्यासकार्डमा अभ्यास गर्नुहोस्। अर्थ, उदाहरण र सुझावसहितको शब्दावली सेटले पढाइ बुझ्न सजिलो बनाउँछ।"
        : "Practise GRE and TOEFL vocabulary with flashcards. Review word meaning, usage examples and exam tips in focused sets to improve reading comprehension.",
  });
}

export default async function VocabPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);

  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd(locale, [
          homeBreadcrumb(locale),
          { name: dict.nav.vocab, path: "/vocab" },
        ])}
      />
      <Suspense fallback={<p className="page-container py-12 text-sm text-ink-muted">{dict.vocab.loading}</p>}>
        <VocabView locale={locale} dict={dict} />
      </Suspense>
    </>
  );
}
