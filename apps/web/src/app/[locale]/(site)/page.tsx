import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Button } from "@prashnex/ui";
import { getDictionary, isLocale, t } from "@/i18n";
import { apiGet, demoExams } from "@/lib/api";
import type { ExamSummaryDto, NoticeDto } from "@/lib/types";
import { NoticeCard } from "@/components/notice-card";
import { ExamCard } from "@/components/exam-card";
import { SupportNote } from "@/components/support-note";
import { DonationBanner } from "@/components/donation-banner";
import { JsonLd } from "@/components/json-ld";
import { ConstellationGraph } from "@/components/graphics/constellation-graph";
import { LottiePlayer } from "@/components/motion/lottie-player";
import { sortByExamOrder } from "@/lib/study-notes";
import { faqJsonLd, pageMetadata, webApplicationJsonLd } from "@/lib/seo";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return pageMetadata({
    locale,
    path: "/",
    title:
      locale === "ne"
        ? "लोकसेवा, NEC, GRE, TOEFL मोक टेस्ट र नोट्स | Prashnex"
        : "Loksewa, NEC License, GRE & TOEFL Mock Tests | Prashnex",
    description:
      locale === "ne"
        ? "लोकसेवा, कम्प्युटर इन्जिनियरिङ, NEC लाइसेन्स, GRE र TOEFL का लागि निःशुल्क नोट्स, अभ्यास प्रश्न, मोक परीक्षा र प्रगति विवरण। अहिले सुरु गर्नुहोस्।"
        : "Free Loksewa, Computer Engineering, NEC License, GRE and TOEFL exam prep: study notes, human-reviewed MCQs, timed mock tests and honest progress.",
  });
}

const homeFaq = {
  en: [
    {
      question: "What is Prashnex?",
      answer:
        "Prashnex is a free exam-preparation website for Nepal. It offers human-reviewed MCQs with explanations, subject-wise study notes, timed mock tests and honest progress tracking for Loksewa, Computer Engineering, NEC License, GRE and TOEFL.",
    },
    {
      question: "Which exams does Prashnex cover?",
      answer:
        "Prashnex supports Loksewa (Public Service Commission), Computer Engineering, NEC License, TOEFL and GRE. Each exam page lists the available study notes, practice questions, mock tests and syllabus topics so you can see what is ready before you start.",
    },
    {
      question: "Are the notes and mock tests free?",
      answer:
        "Yes. Notes, MCQ practice, mock tests and progress tracking are free during the beta. You can support the project with a voluntary donation. Any future paid plan will be announced before it starts.",
    },
    {
      question: "Can I resume a practice session after leaving?",
      answer:
        "Yes. Your answers save while you practice, including when you close the page. Open your dashboard to see the saved session with a progress bar and continue from the same question.",
    },
  ],
  ne: [
    {
      question: "प्रश्नेक्स के हो?",
      answer:
        "प्रश्नेक्स नेपालका लागि निःशुल्क परीक्षा तयारी वेबसाइट हो। यहाँ मानिसद्वारा जाँचिएका व्याख्यासहितका MCQ, विषयअनुसार नोट्स, समयबद्ध मोक परीक्षा र इमानदार प्रगति ट्र्याकिङ पाइन्छ। लोकसेवा, कम्प्युटर इन्जिनियरिङ, NEC लाइसेन्स, GRE र TOEFL का लागि तयारी गर्न सकिन्छ।",
    },
    {
      question: "प्रश्नेक्सले कुन परीक्षाहरू समेट्छ?",
      answer:
        "प्रश्नेक्सले लोकसेवा, कम्प्युटर इन्जिनियरिङ, NEC लाइसेन्स, TOEFL र GRE समेट्छ। हरेक परीक्षा पेजमा उपलब्ध अध्ययन नोट्स, अभ्यास प्रश्न, मोक परीक्षा र पाठ्यक्रम विषय सूची देखिन्छ, जसले तपाईंलाई सुरु गर्नुअघि के तयार छ भन्ने स्पष्ट हुन्छ।",
    },
    {
      question: "नोट्स र मोक परीक्षा निःशुल्क छन्?",
      answer:
        "हो। बिटाको समयमा नोट्स, MCQ अभ्यास, मोक परीक्षा र प्रगति ट्र्याकिङ निःशुल्क छन्। तपाईंले मन लागे स्वैच्छिक चन्दाले सहयोग गर्न सक्नुहुन्छ। भविष्यमा कुनै सशुल्क योजना सुरु गर्नुअघि जानकारी दिइनेछ।",
    },
    {
      question: "अभ्यास सत्र बीचमा छोडेर फेरि जारी राख्न सकिन्छ?",
      answer:
        "सकिन्छ। अभ्यास गर्दा तपाईंका उत्तर सुरक्षित हुन्छन्, पेज बन्द गरे पनि। ड्यासबोर्डमा गएर प्रगति बारसहित सुरक्षित सत्र देख्नुहोस् र उही प्रश्नबाट अभ्यास जारी राख्नुहोस्।",
    },
  ],
} as const;

export default async function LandingPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);

  const [data, noticeData] = await Promise.all([
    apiGet<{ exams: ExamSummaryDto[] }>("/exams"),
    apiGet<{ notices: NoticeDto[] }>("/notices"),
  ]);
  const notices = (noticeData?.notices ?? []).slice(0, 3);
  const faqs = homeFaq[locale];
  const exams: ExamSummaryDto[] = sortByExamOrder(
    data?.exams && data.exams.length > 0
      ? data.exams
      : demoExams.map((exam) => ({ ...exam, languages: [...exam.languages] })),
  );

  const steps = [
    { meta: dict.landing.how1Meta, title: dict.landing.how1Title, body: dict.landing.how1Body },
    { meta: dict.landing.how2Meta, title: dict.landing.how2Title, body: dict.landing.how2Body },
    { meta: dict.landing.how3Meta, title: dict.landing.how3Title, body: dict.landing.how3Body },
    { meta: dict.landing.how4Meta, title: dict.landing.how4Title, body: dict.landing.how4Body },
  ];

  return (
    <>
      <JsonLd
        data={[
          webApplicationJsonLd(
            locale,
            `${dict.common.appName} — ${dict.common.tagline}`,
            dict.landing.subtitle,
          ),
          faqJsonLd(faqs.map((item) => ({ question: item.question, answer: item.answer }))),
        ]}
      />
      <DonationBanner locale={locale} dict={dict} />
      <section className="border-b border-line">
        <div className="page-container grid gap-12 py-14 sm:py-20 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16 lg:py-24">
          <div>
            <p className="eyebrow" data-hero>
              {dict.landing.eyebrow}
            </p>

            <h1
              className="mt-6 font-display text-[clamp(2.9rem,6.4vw,4.9rem)] leading-[0.98] tracking-[-0.035em] text-ink"
              data-hero
            >
              <span className="block">{dict.landing.titleA}</span>
              <span className="block">{dict.landing.titleB}</span>
              <span className="block italic text-brand-700 dark:text-brand-300">
                {dict.landing.titleC}
              </span>
            </h1>

            <p className="mt-6 max-w-xl text-base leading-7 text-ink-muted" data-hero>
              {dict.landing.subtitle}
            </p>

            <div className="mt-8 flex flex-wrap gap-3" data-hero>
              <Link href={`/${locale}/exams`}>
                <Button size="lg">{dict.landing.ctaPrimary}</Button>
              </Link>
              <Link href={`/${locale}/practice`}>
                <Button size="lg" variant="secondary">
                  {dict.nav.practice}
                </Button>
              </Link>
            </div>

            <ul
              className="mt-10 flex flex-wrap gap-x-6 gap-y-2 border-t border-line pt-5 text-xs text-ink-muted"
              data-hero
            >
              {[
                dict.landing.trustReviewed,
                dict.landing.trustBilingual,
                dict.landing.trustOffline,
              ].map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>

          <div
            className="border-t border-line pt-5 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0"
            data-hero
          >
            <div className="mb-7 overflow-hidden rounded-xl border border-line bg-surface shadow-[var(--shadow-card)]">
              <div className="relative" data-motion="drift">
                <Image
                  src="/images/study-hero.webp"
                  alt={dict.media.heroImageAlt}
                  width={1000}
                  height={744}
                  priority
                  sizes="(min-width: 1024px) 42vw, 100vw"
                  className="aspect-[4/3] h-auto w-full object-cover"
                />
                <div className="absolute bottom-3 left-3 flex items-center gap-2 rounded-lg border border-line bg-surface/95 px-2.5 py-2 shadow-[var(--shadow-card)] backdrop-blur-sm">
                  <LottiePlayer src="/lottie/progress-check.json" className="size-9 shrink-0" />
                  <span className="text-[11px] font-semibold leading-tight text-ink">
                    {dict.landing.readinessLabel}
                  </span>
                </div>
              </div>
            </div>
            <div className="flex items-baseline justify-between gap-4">
              <p className="eyebrow">{dict.exams.title}</p>
              <Link
                href={`/${locale}/exams`}
                className="text-[11px] font-semibold text-ink-muted underline underline-offset-4 hover:text-ink"
              >
                {dict.common.viewAll}
              </Link>
            </div>
            <ol className="mt-4 border-t border-line">
              {exams.map((exam, index) => (
                <li key={exam.slug} className="border-b border-line/70">
                  <Link
                    href={`/${locale}/exams/${exam.slug}`}
                    className="group flex items-baseline gap-3 py-3.5"
                  >
                    <span className="w-5 font-mono text-[10px] tabular-nums text-ink-muted">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-display text-[19px] leading-tight text-ink transition-colors group-hover:text-brand-700 dark:group-hover:text-brand-200">
                        {locale === "ne" && exam.nameNe ? exam.nameNe : exam.name}
                      </span>
                      <span className="mt-0.5 block text-[11px] text-ink-muted">
                        {t(dict.exams.questionsCount, { count: exam.questionCount })}
                      </span>
                    </span>
                    <span
                      className="text-xs text-ink-muted transition-transform group-hover:translate-x-0.5"
                      aria-hidden="true"
                    >
                      →
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section className="border-b border-line" aria-labelledby="start-here-title" data-reveal>
        <div className="page-container py-8 sm:py-10">
          <h2
            id="start-here-title"
            className="font-display text-2xl leading-tight tracking-[-0.02em] text-ink"
          >
            {locale === "ne" ? "आवश्यक विषयबाट सुरु गर्नुहोस्" : "Start with the section you need"}
          </h2>
          <ul className="mt-4 flex flex-wrap gap-2.5">
            {[
              {
                href: `/${locale}/notes`,
                label:
                  locale === "ne"
                    ? "लोकसेवा, NEC, GRE र TOEFL का अध्ययन नोट्स"
                    : "Study Notes for Loksewa, NEC, GRE and TOEFL",
              },
              {
                href: `/${locale}/practice`,
                label:
                  locale === "ne"
                    ? "व्याख्या र स्रोतसहितका अभ्यास प्रश्न"
                    : "Practice Questions with explanations and sources",
              },
              {
                href: `/${locale}/exams`,
                label: locale === "ne" ? "परीक्षाअनुसार मोक परीक्षा" : "Timed Mock Tests by exam",
              },
              {
                href: `/${locale}/sign-in`,
                label:
                  locale === "ne"
                    ? "प्रगति सुरक्षित गर्न साइन इन गर्नुहोस्"
                    : "Sign in to save your progress",
              },
            ].map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="inline-flex rounded-md border border-line bg-surface px-3.5 py-2 text-xs font-semibold text-ink transition-colors hover:border-brand-600/50 hover:text-brand-800 dark:hover:text-brand-200"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="border-y border-line bg-surface/60">
        <div className="page-container py-14 sm:py-20">
          <div className="max-w-2xl">
            <p className="eyebrow">{dict.common.appName}</p>
            <h2 className="mt-3 font-display text-3xl leading-[1.08] tracking-[-0.025em] text-ink sm:text-[2.4rem]">
              {dict.landing.getTitle}
            </h2>
            <p className="mt-3 text-sm leading-7 text-ink-muted">{dict.landing.getBody}</p>
          </div>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { title: dict.landing.get1Title, body: dict.landing.get1Body },
              { title: dict.landing.get2Title, body: dict.landing.get2Body },
              { title: dict.landing.get3Title, body: dict.landing.get3Body },
              { title: dict.landing.get4Title, body: dict.landing.get4Body },
              { title: dict.landing.get5Title, body: dict.landing.get5Body },
              { title: dict.landing.get6Title, body: dict.landing.get6Body },
            ].map((item) => (
              <div key={item.title} className="rounded-lg border border-line bg-surface p-5">
                <h3 className="font-display text-lg leading-snug tracking-[-0.015em] text-ink">
                  {item.title}
                </h3>
                <p className="mt-2 text-[13px] leading-6 text-ink-muted">{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="page-container py-14 sm:py-20">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div className="max-w-2xl">
            <p className="eyebrow">{dict.nav.exams}</p>
            <h2 className="mt-3 font-display text-3xl leading-[1.08] tracking-[-0.025em] text-ink sm:text-[2.4rem]">
              {dict.landing.examsTitle}
            </h2>
            <p className="mt-3 text-sm leading-7 text-ink-muted">{dict.landing.examsBody}</p>
          </div>
          <Link
            href={`/${locale}/exams`}
            className="text-xs font-semibold text-brand-800 underline decoration-brand-700/25 underline-offset-4 hover:decoration-brand-700 dark:text-brand-200"
          >
            {dict.common.viewAll} →
          </Link>
        </div>

        <div
          className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5"
          data-reveal
        >
          {exams.map((exam, index) => (
            <ExamCard key={exam.slug} exam={exam} locale={locale} dict={dict} index={index} />
          ))}
        </div>
      </section>

      <section className="border-y border-line bg-surface/60">
        <div className="page-container py-14 sm:py-20">
          <div className="grid gap-5 lg:grid-cols-[0.85fr_1.15fr] lg:items-end">
            <h2 className="max-w-lg font-display text-3xl leading-[1.08] tracking-[-0.025em] text-ink sm:text-[2.4rem]">
              {dict.landing.howTitle}
            </h2>
            <p className="max-w-xl text-sm leading-7 text-ink-muted lg:justify-self-end">
              {dict.landing.howBody}
            </p>
          </div>

          <ol
            className="mt-10 grid gap-x-8 gap-y-8 border-t border-line pt-8 sm:grid-cols-2 lg:grid-cols-4"
            data-reveal
          >
            {steps.map((step, index) => (
              <li key={step.title}>
                <div className="flex items-baseline justify-between gap-3">
                  <span className="font-display text-2xl leading-none text-brand-700 dark:text-brand-300">
                    0{index + 1}
                  </span>
                  <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-muted">
                    {step.meta}
                  </span>
                </div>
                <h3 className="mt-4 font-display text-xl leading-snug tracking-[-0.015em] text-ink">
                  {step.title}
                </h3>
                <p className="mt-2 text-[13px] leading-6 text-ink-muted">{step.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="page-container grid gap-8 py-14 sm:py-20 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-14">
        <div
          className="overflow-hidden rounded-xl border border-line bg-surface shadow-[var(--shadow-card)]"
          data-reveal
        >
          <div className="relative">
            <Image
              src="/images/study-progress.webp"
              alt={dict.media.progressImageAlt}
              width={1000}
              height={667}
              sizes="(min-width: 1024px) 50vw, 100vw"
              className="aspect-[3/2] h-auto w-full object-cover"
            />
            <div className="absolute right-3 top-3 rounded-lg border border-line bg-surface/95 p-2 shadow-[var(--shadow-card)] backdrop-blur-sm">
              <LottiePlayer src="/lottie/focus-bars.json" className="size-16 sm:size-20" />
            </div>
          </div>
          <div className="flex items-center justify-between gap-3 border-t border-line px-4 py-3">
            <p className="text-xs font-semibold text-ink">{dict.common.tagline}</p>
            <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-muted">
              {dict.common.free}
            </span>
          </div>
        </div>

        <div data-reveal>
          <div className="border-t border-line pt-5">
            <h2 className="font-display text-2xl leading-tight tracking-[-0.02em] text-ink">
              {dict.landing.readinessLabel}
            </h2>
            <p className="mt-3 max-w-md text-sm leading-7 text-ink-muted">
              {dict.landing.readinessBody}
            </p>
          </div>
          <div className="mt-8 border-t border-line pt-5">
            <h2 className="font-display text-2xl leading-tight tracking-[-0.02em] text-ink">
              {dict.landing.networkTitle}
            </h2>
            <p className="mt-3 max-w-md text-sm leading-7 text-ink-muted">
              {dict.landing.networkBody}
            </p>
          </div>
          <div className="mt-6 rounded-lg border border-line bg-surface p-2">
            <div className="flex items-center justify-between gap-3 px-2 pt-1">
              <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
                {dict.media.graphLabel}
              </span>
              <span className="size-1.5 rounded-full bg-accent-500" aria-hidden="true" />
            </div>
            <ConstellationGraph className="mt-1 h-36 w-full sm:h-40" />
          </div>
        </div>
      </section>

      {notices.length > 0 ? (
        <section className="border-y border-line bg-surface/60">
          <div className="page-container py-14 sm:py-20">
            <div className="flex flex-wrap items-end justify-between gap-5">
              <div className="max-w-2xl">
                <p className="eyebrow">{dict.notices.eyebrow}</p>
                <h2 className="mt-3 font-display text-3xl leading-[1.08] tracking-[-0.025em] text-ink sm:text-[2.4rem]">
                  {dict.notices.homeTitle}
                </h2>
                <p className="mt-3 text-sm leading-7 text-ink-muted">{dict.notices.homeBody}</p>
              </div>
              <Link
                href={`/${locale}/notices`}
                className="text-xs font-semibold text-brand-800 underline decoration-brand-700/25 underline-offset-4 hover:decoration-brand-700 dark:text-brand-200"
              >
                {dict.notices.viewAll} →
              </Link>
            </div>
            <div
              className="mt-7 rounded-lg border border-line bg-surface p-5 sm:p-7"
              data-reveal
            >
              {notices.map((notice) => (
                <NoticeCard key={notice.id} notice={notice} dict={dict} compact />
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <section className="border-y border-line bg-surface/60">
        <div className="page-container py-14 sm:py-20">
          <div className="max-w-2xl">
            <p className="eyebrow">FAQ</p>
            <h2 className="mt-3 font-display text-3xl leading-[1.08] tracking-[-0.025em] text-ink sm:text-[2.4rem]">
              {locale === "ne" ? "प्रश्नेक्सबारे प्रश्नोत्तर" : "Questions about Prashnex"}
            </h2>
          </div>
          <div className="mt-7 space-y-2.5" data-reveal>
            {faqs.map((faq) => (
              <details
                key={faq.question}
                className="group rounded-md border border-line bg-surface px-5 py-4"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-semibold text-ink">
                  <h3 className="font-sans text-sm font-semibold leading-6 text-ink">
                    {faq.question}
                  </h3>
                  <span className="text-ink-muted group-open:hidden" aria-hidden="true">
                    +
                  </span>
                  <span className="hidden text-ink-muted group-open:inline" aria-hidden="true">
                    −
                  </span>
                </summary>
                <p className="mt-2 text-sm leading-6 text-ink-muted">{faq.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <SupportNote dict={dict} id="support" />

      <section className="page-container pt-14 sm:pt-20">
        <div
          className="flex flex-col items-start justify-between gap-6 rounded-lg border border-line bg-surface px-6 py-8 sm:flex-row sm:items-center sm:px-8"
          data-reveal
        >
          <div>
            <p className="eyebrow">{dict.common.tagline}</p>
            <h2 className="mt-3 font-display text-2xl leading-tight tracking-[-0.02em] text-ink sm:text-[1.8rem]">
              {dict.landing.finalTitle}
            </h2>
            <p className="mt-2 text-sm text-ink-muted">{dict.landing.finalBody}</p>
          </div>
          <Link href={`/${locale}/exams`} className="shrink-0">
            <Button size="lg">{dict.landing.ctaPrimary}</Button>
          </Link>
        </div>
      </section>
    </>
  );
}
