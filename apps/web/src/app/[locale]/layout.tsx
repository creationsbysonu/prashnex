import type { Metadata } from "next";
import { notFound } from "next/navigation";
import "../globals.css";
import { getDictionary, isLocale, locales } from "@/i18n";
import { RegisterServiceWorker } from "@/components/register-sw";

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const isNe = locale === "ne";
  return {
    title: {
      default: isNe
        ? "प्रश्नेक्स — अभ्यास। प्रदर्शन। प्रगति।"
        : "Prashnex — Practice. Perform. Progress.",
      template: "%s · Prashnex",
    },
    description: isNe
      ? "लोकसेवा, कम्प्युटर इन्जिनियरिङ, NEC लाइसेन्स, GRE र TOEFL का लागि गुणस्तरीय MCQ अभ्यास, मोक परीक्षा र प्रगति विश्लेषण।"
      : "Focused MCQ practice, timed mock tests and honest progress for Loksewa, Computer Engineering, NEC License, GRE and TOEFL.",
    manifest: "/manifest.webmanifest",
    applicationName: "Prashnex",
    icons: { icon: "/icon.svg" },
    openGraph: {
      title: "Prashnex",
      description: "Practice. Perform. Progress.",
      type: "website",
    },
    robots: { index: true, follow: true },
  };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);

  return (
    <html lang={locale} className="h-full">
      <body className="flex min-h-full flex-col">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-brand-800 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
        >
          {locale === "ne" ? "मुख्य सामग्रीमा जानुहोस्" : "Skip to main content"}
        </a>
        {children}
        <RegisterServiceWorker />
        <span className="sr-only">{dict.common.tagline}</span>
      </body>
    </html>
  );
}
