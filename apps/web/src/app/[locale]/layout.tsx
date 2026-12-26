import type { Metadata } from "next";
import { notFound } from "next/navigation";
import "../globals.css";
import { getDictionary, isLocale, locales } from "@/i18n";
import { RegisterServiceWorker } from "@/components/register-sw";
import { ThemeSync } from "@/components/theme-sync";
import { JsonLd } from "@/components/json-ld";
import {
  DEFAULT_OG_IMAGE,
  SITE_NAME,
  SITE_URL,
  organizationJsonLd,
  siteNavigationJsonLd,
  websiteJsonLd,
} from "@/lib/seo";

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
  const title = isNe
    ? "लोकसेवा, NEC, GRE र TOEFL मोक टेस्ट तयारी | Prashnex"
    : "Loksewa, NEC License, GRE & TOEFL Mock Tests | Prashnex";
  const description = isNe
    ? "लोकसेवा, कम्प्युटर इन्जिनियरिङ, NEC लाइसेन्स, GRE र TOEFL का लागि निःशुल्क नोट्स, MCQ अभ्यास, समयबद्ध मोक परीक्षा र इमानदार प्रगति। अहिले सुरु गर्नुहोस्।"
    : "Free exam preparation for Nepal: Loksewa, Computer Engineering, NEC License, GRE and TOEFL notes, MCQ practice, timed mock tests and honest progress.";
  return {
    metadataBase: new URL(SITE_URL),
    title: {
      default: title,
      template: `%s | ${SITE_NAME}`,
    },
    description,
    manifest: "/manifest.webmanifest",
    applicationName: SITE_NAME,
    icons: { icon: "/icon.svg" },
    openGraph: {
      title,
      description,
      type: "website",
      siteName: SITE_NAME,
      locale: isNe ? "ne_NP" : "en_US",
      alternateLocale: isNe ? "en_US" : "ne_NP",
      images: [DEFAULT_OG_IMAGE],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [DEFAULT_OG_IMAGE.url],
    },
    robots: { index: true, follow: true },
    verification: {
      google: "mXv_FO4oMsGEnluArDw-4hSHdG0Tb-qAR4Rsdq955Zg",
    },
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
  const navigation = [
    { name: dict.nav.exams, path: "/exams" },
    { name: dict.nav.notes, path: "/notes" },
    { name: dict.nav.vocab, path: "/vocab" },
    { name: dict.nav.saved, path: "/saved" },
    { name: dict.nav.notices, path: "/notices" },
    { name: dict.nav.features, path: "/features" },
    { name: dict.nav.pricing, path: "/pricing" },
    { name: dict.nav.help, path: "/help" },
    { name: dict.nav.signIn, path: "/sign-in" },
  ];

  return (
    <html lang={locale} className="h-full" data-palette="cream" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){var d=document.documentElement;var p=null;var t=null;try{p=localStorage.getItem("px_palette");t=localStorage.getItem("px_theme");}catch(e){}if(p==="red"||p==="blue"||p==="opal"||p==="cream")d.dataset.palette=p;if(t==="dark")d.classList.add("dark");else if(t==="light")d.classList.remove("dark");else d.classList.toggle("dark",!!(window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches));})();`,
          }}
        />
      </head>
      <body className="flex min-h-full flex-col">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-brand-800 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
        >
          {locale === "ne" ? "मुख्य सामग्रीमा जानुहोस्" : "Skip to main content"}
        </a>
        {children}
        <ThemeSync />
        <RegisterServiceWorker />
        <JsonLd
          data={[
            organizationJsonLd(),
            websiteJsonLd(),
            siteNavigationJsonLd(locale, navigation),
          ]}
        />
        <span className="sr-only">{dict.common.tagline}</span>
      </body>
    </html>
  );
}
