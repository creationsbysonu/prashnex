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
    path: "/about",
    title: locale === "ne" ? "प्रश्नेक्सबारे | नेपालको परीक्षा तयारी" : "About Prashnex | Exam Prep for Nepal",
    description:
      locale === "ne"
        ? "प्रश्नेक्स नेपालका लागि बनेको परीक्षा तयारी प्लेटफर्म हो। मानिसद्वारा जाँचिएका प्रश्न, स्पष्ट व्याख्या, नोट्स र इमानदार प्रगति हाम्रो उद्देश्य हो।"
        : "Prashnex is an exam-preparation platform built for Nepal. Learn how we keep content human-reviewed, progress honest and practice calm for Loksewa, NEC and more.",
  });
}

export default async function AboutPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);

  return (
    <div className="page-container max-w-4xl py-12 sm:py-16">
      <JsonLd
        data={breadcrumbJsonLd(locale, [
          homeBreadcrumb(locale),
          { name: dict.footer.about, path: "/about" },
        ])}
      />
      <Badge tone="brand">{dict.footer.about}</Badge>
      <h1 className="mt-4 text-4xl leading-[1.04] tracking-[-0.04em] text-ink sm:text-5xl" data-hero>
        {dict.common.tagline}
      </h1>
      <p className="mt-4 text-base leading-8 text-ink-muted" lang="en">
        Prashnex is an exam-preparation platform built for Nepal. Our aim is simple: make serious
        MCQ preparation clearer, more honest, and easier to sustain. We publish reviewed questions
        with explanations and sources, give learners a calm place to practise, and present progress
        as an estimate rather than a promise.
      </p>

      <div className="mt-8 grid gap-4 sm:grid-cols-2" data-reveal>
        {[
          {
            title: "Learner trust first",
            body: "We do not use fake urgency, loss-framed streaks, or engagement dark patterns. If we cannot substantiate a claim, we do not show it.",
          },
          {
            title: "Content is governed",
            body: "Every question has an author, a reviewer, a source, and a lifecycle. AI cannot publish content; humans approve it.",
          },
          {
            title: "Built for Nepal's networks",
            body: "Mobile-first layouts, small payloads, local autosave, and an installable PWA are foundational requirements, not extras.",
          },
          {
            title: "Honest about legality",
            body: "We are preparing privacy and terms documents for qualified legal review. We do not claim compliance with specific laws before that review is complete.",
          },
        ].map((item) => (
          <Card key={item.title} className="p-6">
            <h2 className="text-sm font-semibold text-ink" lang="en">
              {item.title}
            </h2>
            <p className="mt-2 text-sm leading-6 text-ink-muted" lang="en">
              {item.body}
            </p>
          </Card>
        ))}
      </div>

      <div className="mt-8 flex flex-wrap gap-3">
        <Link href={`/${locale}/contact`}>
          <Button>{dict.footer.contact}</Button>
        </Link>
        <Link href={`/${locale}/help`}>
          <Button variant="secondary">{dict.footer.help}</Button>
        </Link>
      </div>
    </div>
  );
}
