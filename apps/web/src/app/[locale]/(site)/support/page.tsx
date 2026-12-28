import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDictionary, isLocale } from "@/i18n";
import { SupportNote } from "@/components/support-note";
import type { DonationResult } from "@/components/donation-panel";
import { JsonLd } from "@/components/json-ld";
import { breadcrumbJsonLd, homeBreadcrumb, pageMetadata } from "@/lib/seo";

const LOCAL_PAYMENT_PROVIDERS = ["esewa", "khalti", "connectips"] as const;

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
        ? "प्रश्नेक्स निःशुल्क राख्न स्वैच्छिक चन्दा दिनुहोस्। नेपालबाट eSewa, Khalti वा connectIPS बाट भुक्तानी गर्नुहोस्। अन्तर्राष्ट्रिय कार्ड भुक्तानी चाँडै आउँदैछ।"
        : "Help keep Prashnex free. Donate from Nepal with eSewa, Khalti or connectIPS. International card payments with Stripe are coming soon.",
  });
}

export default async function SupportPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);
  const search = await searchParams;
  const providerValue = typeof search.provider === "string" ? search.provider : undefined;
  const result: DonationResult | undefined =
    search.donation === "success" || search.donation === "failed"
      ? {
          status: search.donation,
          provider:
            providerValue &&
            (LOCAL_PAYMENT_PROVIDERS as readonly string[]).includes(providerValue)
              ? providerValue
              : undefined,
        }
      : undefined;

  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd(locale, [
          homeBreadcrumb(locale),
          { name: dict.support.eyebrow, path: "/support" },
        ])}
      />
      <SupportNote dict={dict} locale={locale} full result={result} />
    </>
  );
}
