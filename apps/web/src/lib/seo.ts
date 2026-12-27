import type { Metadata } from "next";
import type { Locale } from "@/i18n";

export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://prashnexmocktester.vercel.app"
).replace(/\/+$/, "");

export const SITE_NAME = "Prashnex";
export const SITE_EMAIL = "worksbysonu@gmail.com";

export const DEFAULT_OG_IMAGE = {
  url: `${SITE_URL}/og-image.png`,
  width: 1200,
  height: 630,
  alt: "Prashnex — Loksewa, NEC License, GRE and TOEFL exam preparation for Nepal",
};

export const PUBLIC_PATHS = [
  "",
  "/exams",
  "/daily",
  "/notes",
  "/vocab",
  "/notices",
  "/features",
  "/pricing",
  "/help",
  "/about",
  "/contact",
  "/support",
  "/security",
  "/legal/terms",
  "/legal/privacy",
  "/legal/cookies",
] as const;

export const EXAM_SLUGS = [
  "computer-engineering",
  "nec-license",
  "loksewa",
  "toefl",
  "gre",
] as const;

function absolutePath(locale: Locale, path: string): string {
  const clean = path === "/" ? "" : path.startsWith("/") ? path : `/${path}`;
  return `${SITE_URL}/${locale}${clean}`;
}

export function pageMetadata({
  locale,
  path,
  title,
  description,
  image = DEFAULT_OG_IMAGE,
}: {
  locale: Locale;
  path: string;
  title: string;
  description: string;
  image?: { url: string; width: number; height: number; alt: string };
}): Metadata {
  const canonical = absolutePath(locale, path);
  const enUrl = absolutePath("en", path);
  const neUrl = absolutePath("ne", path);
  return {
    title: { absolute: title },
    description,
    alternates: {
      canonical,
      languages: {
        en: enUrl,
        ne: neUrl,
        "x-default": enUrl,
      },
    },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: SITE_NAME,
      locale: locale === "ne" ? "ne_NP" : "en_US",
      alternateLocale: locale === "ne" ? "en_US" : "ne_NP",
      type: "website",
      images: [image],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image.url],
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-image-preview": "large",
        "max-snippet": -1,
      },
    },
  };
}

export function privatePageMetadata(locale: Locale, title: string): Metadata {
  return {
    title: { absolute: title },
    robots: {
      index: false,
      follow: true,
      googleBot: { index: false, follow: true },
    },
    alternates: { canonical: absolutePath(locale, "/") },
  };
}

export function organizationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${SITE_URL}/#organization`,
    name: SITE_NAME,
    url: SITE_URL,
    logo: `${SITE_URL}/icon.svg`,
    email: SITE_EMAIL,
    description:
      "Prashnex is a free bilingual exam-preparation platform for Nepal. It offers reviewed MCQs, study notes, timed mock tests and honest progress tracking for Loksewa, Computer Engineering, NEC License, GRE and TOEFL.",
    areaServed: { "@type": "Country", name: "Nepal" },
    knowsLanguage: ["en", "ne"],
  };
}

export function websiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${SITE_URL}/#website`,
    name: SITE_NAME,
    alternateName: "Prashnex Nepal",
    url: SITE_URL,
    inLanguage: ["en-NP", "ne-NP"],
    publisher: { "@id": `${SITE_URL}/#organization` },
  };
}

export function siteNavigationJsonLd(
  locale: Locale,
  items: Array<{ name: string; path: string }>,
) {
  return {
    "@context": "https://schema.org",
    "@type": "SiteNavigationElement",
    "@id": `${SITE_URL}/${locale}#site-navigation`,
    name: items.map((item) => item.name),
    url: items.map((item) => absolutePath(locale, item.path)),
    inLanguage: locale === "ne" ? "ne-NP" : "en-NP",
  };
}

export function webApplicationJsonLd(
  locale: Locale,
  name: string,
  description: string,
) {
  return {
    "@context": "https://schema.org",
    "@type": ["EducationalApplication", "WebApplication"],
    name,
    url: absolutePath(locale, "/"),
    description,
    applicationCategory: "EducationalApplication",
    operatingSystem: "Any modern web browser",
    browserRequirements: "Requires a modern web browser with JavaScript.",
    inLanguage: locale === "ne" ? "ne-NP" : "en-NP",
    isAccessibleForFree: true,
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "NPR",
      description: "Free during beta",
    },
    publisher: { "@id": `${SITE_URL}/#organization` },
    featureList: [
      "Human-reviewed MCQ practice with explanations and sources",
      "Timed mock tests with negative marking",
      "Subject-wise study notes and PDF downloads",
      "Offline-resilient progress saving and resume",
      "Honest readiness estimate",
      "Bilingual English and Nepali interface",
    ],
  };
}

export function breadcrumbJsonLd(
  locale: Locale,
  items: Array<{ name: string; path: string }>,
) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absolutePath(locale, item.path),
    })),
  };
}

export function homeBreadcrumb(locale: Locale) {
  return { name: locale === "ne" ? "गृहपृष्ठ" : "Home", path: "/" };
}

export function faqJsonLd(items: Array<{ question: string; answer: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };
}
