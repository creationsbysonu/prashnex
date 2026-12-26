import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge } from "@prashnex/ui";
import { getDictionary, isLocale } from "@/i18n";
import { JsonLd } from "@/components/json-ld";
import { breadcrumbJsonLd, faqJsonLd, homeBreadcrumb, pageMetadata } from "@/lib/seo";

const faqs = [
  {
    q: "Is Prashnex free?",
    a: "Yes. Prashnex is free during the beta. You can support it with a voluntary donation. We will announce any paid plan before it is introduced.",
  },
  {
    q: "Which exams are supported?",
    a: "The catalog covers Computer Engineering, NEC License, Loksewa, TOEFL and GRE. Each exam has official syllabi, study notes, topic practice and mock tests where available.",
  },
  {
    q: "What happens if my internet drops during a test?",
    a: "Your answers are saved on your device immediately and synced to the server when the connection returns. The attempt and its timer live on the server, so you can resume after a refresh.",
  },
  {
    q: "Do you use my camera or microphone?",
    a: "Most mock tests do not use your camera or microphone. TOEFL Speaking tasks record audio only inside your browser tab for practice; the recording is not uploaded. The camera check is optional and nothing is uploaded.",
  },
  {
    q: "How is my preparation level calculated?",
    a: "It combines topic-level accuracy (weighted by difficulty), syllabus coverage, and recent consistency. Low-evidence topics are pulled toward the midpoint. It is a study estimate, not a prediction.",
  },
  {
    q: "Can I delete my account?",
    a: "Yes. Settings includes account deletion. Your profile is anonymised and you are signed out of all devices. Some records are retained without personal identifiers for integrity and legal reasons.",
  },
  {
    q: "How do I report a question issue?",
    a: "Open the question review after a test and use the report action, or contact support with the public question ID. Reported questions are triaged by the content team.",
  },
];

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return pageMetadata({
    locale,
    path: "/help",
    title:
      locale === "ne" ? "सहयोग र परीक्षा सम्बन्धी प्रश्न | Prashnex" : "Help & Exam FAQs | Prashnex",
    description:
      locale === "ne"
        ? "प्रश्नेक्स कसरी प्रयोग गर्ने, निःशुल्क छ वा छैन, इन्टरनेट गए के हुन्छ र तयारी स्तर कसरी गणना हुन्छ जस्ता सामान्य प्रश्नका छोटा उत्तर।"
        : "Answers to common Prashnex questions: is it free, which exams are supported, offline test saving, camera and microphone use, readiness scores and account deletion.",
  });
}

export default async function HelpPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);

  return (
    <div className="page-container max-w-3xl py-12 sm:py-16">
      <JsonLd
        data={[
          breadcrumbJsonLd(locale, [
            homeBreadcrumb(locale),
            { name: dict.nav.help, path: "/help" },
          ]),
          faqJsonLd(faqs.map((faq) => ({ question: faq.q, answer: faq.a }))),
        ]}
      />
      <Badge tone="brand">{dict.footer.help}</Badge>
      <h1 className="mt-4 text-4xl leading-[1.04] tracking-[-0.04em] text-ink sm:text-5xl" data-hero>
        {dict.footer.help}
      </h1>
      <p className="mt-3 text-sm text-ink-muted" lang="en">
        Short answers to the questions we hear most. Can&apos;t find yours? Use the contact form.
      </p>

      <div className="mt-8 space-y-2.5" data-reveal>
        {faqs.map((faq) => (
          <details key={faq.q} className="group rounded-md border border-line bg-surface px-5 py-4">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-medium text-ink">
              <span lang="en">{faq.q}</span>
              <span className="text-ink-muted group-open:hidden" aria-hidden="true">
                +
              </span>
              <span className="hidden text-ink-muted group-open:inline" aria-hidden="true">
                −
              </span>
            </summary>
            <p className="mt-2 text-sm leading-6 text-ink-muted" lang="en">
              {faq.a}
            </p>
          </details>
        ))}
      </div>

      <div className="mt-8 rounded-lg border border-line bg-surface p-6 text-sm leading-6 text-ink-muted">
        <p lang="en">
          Still stuck? Write to{" "}
          <a href={`mailto:${dict.support.email}`} className="font-semibold text-ink underline decoration-brand-700/35 underline-offset-4">
            {dict.support.email}
          </a>{" "}
          or use the{" "}
          <Link href={`/${locale}/contact`} className="font-semibold text-brand-700 underline underline-offset-4 dark:text-brand-200">
            contact form
          </Link>
          . Include your account email and what you were doing when the issue occurred.
        </p>
      </div>
    </div>
  );
}
