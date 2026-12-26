import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, Button, Card } from "@prashnex/ui";
import { getDictionary, isLocale } from "@/i18n";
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
    path: "/features",
    title:
      locale === "ne" ? "सुविधाहरू: नोट्स, अभ्यास र मोक टेस्ट | Prashnex" : "Features: Notes, Practice & Mock Tests | Prashnex",
    description:
      locale === "ne"
        ? "मानिसद्वारा जाँचिएका प्रश्न, अफलाइनमा उत्तर सुरक्षित, समयबद्ध मोक परीक्षा, इमानदार प्रगति र द्विभाषिक अध्ययन अनुभव। प्रश्नेक्सका मुख्य सुविधाहरू हेर्नुहोस्।"
        : "See Prashnex features: human-reviewed MCQs with sources, timed mocks, answer autosave, resume after refresh, honest readiness estimates and bilingual support.",
  });
}

export default async function FeaturesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);

  const features = [
    {
      title: "Exam-grade question bank",
      body: "Every MCQ carries an author, reviewer, difficulty, learning objective, source, and version history. Nothing reaches learners without human approval.",
    },
    {
      title: "Practice that fits the exam",
      body: "Topic sets, quick mixed practice, custom builders, diagnostics, mistake review, and full-length mocks with section rules and negative marking.",
    },
    {
      title: "A runner built for focus",
      body: "Keyboard-first navigation, a clear question palette, mark-for-review, answer autosave, resume after refresh, and server-authoritative timing.",
    },
    {
      title: "Honest analytics",
      body: "Accuracy, pace, coverage, and consistency are shown together. Readiness is labelled as an estimate, with its methodology available.",
    },
    {
      title: "Explainable recommendations",
      body: "Rule-based suggestions explain why they exist: a weak topic, a due review, a mistake queue, or an approaching target date.",
    },
    {
      title: "Bilingual by design",
      body: "English and Nepali interface, with translated question content where reviewed. Missing translations fall back clearly rather than silently.",
    },
    {
      title: "Privacy-minded",
      body: "Google profile and verified email only. Analytics is first-party, consent-gated, and retention is limited. No camera or microphone access.",
    },
    {
      title: "Reliable on real networks",
      body: "Installable PWA, local answer drafts, and a sync queue so a dropped connection does not cost a learner their attempt.",
    },
  ];

  return (
    <div className="page-container py-12 sm:py-16">
      <JsonLd
        data={breadcrumbJsonLd(locale, [
          homeBreadcrumb(locale),
          { name: dict.nav.features, path: "/features" },
        ])}
      />
      <div className="max-w-2xl" data-hero>
        <Badge tone="brand">{dict.nav.features}</Badge>
        <h1 className="mt-4 text-4xl leading-[1.04] tracking-[-0.04em] text-ink sm:text-5xl">
          {dict.landing.howTitle}
        </h1>
        <p className="mt-3 text-base leading-7 text-ink-muted" lang="en">
          Prashnex is designed around exam outcomes, not engagement metrics.
        </p>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4" data-reveal>
        {features.map((feature) => (
          <Card key={feature.title} className="p-6">
            <h2 className="text-sm font-semibold text-ink" lang="en">
              {feature.title}
            </h2>
            <p className="mt-2 text-sm leading-6 text-ink-muted" lang="en">
              {feature.body}
            </p>
          </Card>
        ))}
      </div>

      <div className="mt-10 flex flex-wrap gap-3">
        <Link href={`/${locale}/exams`}>
          <Button>{dict.landing.ctaSecondary}</Button>
        </Link>
        <Link href={`/${locale}/practice`}>
          <Button variant="secondary">{dict.common.startPractice}</Button>
        </Link>
      </div>
    </div>
  );
}
