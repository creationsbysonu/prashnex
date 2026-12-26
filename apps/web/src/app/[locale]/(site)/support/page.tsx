import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDictionary, isLocale } from "@/i18n";
import { SupportNote } from "@/components/support-note";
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
    path: "/support",
    title: locale === "ne" ? "प्रश्नेक्सलाई सहयोग गर्नुहोस् | चन्दा" : "Support Prashnex | Keep It Free",
    description:
      locale === "ne"
        ? "प्रश्नेक्स निःशुल्क राख्न स्वैच्छिक चन्दा दिनुहोस्। eSewa QR स्क्यान गर्नुहोस् वा सहयोगसम्बन्धी प्रश्नका लागि इमेल गर्नुहोस्। तपाईंको सहयोगले समय र श्रमलाई टेवा दिन्छ।"
        : "Help keep Prashnex free. Donate with the eSewa QR code or email us about support. Your contribution funds the time and work behind free notes, practice and mocks.",
  });
}

export default async function SupportPage({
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
          { name: dict.support.eyebrow, path: "/support" },
        ])}
      />
      <SupportNote dict={dict} />
    </>
  );
}
