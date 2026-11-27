import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge } from "@prashnex/ui";
import { getDictionary, isLocale } from "@/i18n";

const faqs = [
  {
    q: "Is Prashnex free?",
    a: "Yes. Prashnex is free during the beta. We will announce pricing before any paid plan is introduced.",
  },
  {
    q: "Which exams are supported?",
    a: "The catalog starts with Loksewa, Computer Engineering, GRE, and TOEFL, and is designed to add more exams and syllabus versions without code changes.",
  },
  {
    q: "What happens if my internet drops during a test?",
    a: "Your answers are saved on your device immediately and synced to the server when the connection returns. The attempt and its timer live on the server, so you can resume after a refresh.",
  },
  {
    q: "Do you use my camera or microphone?",
    a: "No. Mock tests may record tab switches and disconnects when enabled, and this is disclosed before you start. We do not access your camera or microphone.",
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
      <Badge tone="brand">{dict.footer.help}</Badge>
      <h1 className="mt-4 text-4xl leading-[1.04] tracking-[-0.04em] text-ink sm:text-5xl" data-hero>
        {dict.footer.help}
      </h1>
      <p className="mt-3 text-sm text-ink-muted" lang="en">
        Short answers to the questions we hear most. Can&apos;t find yours? Use the contact form.
      </p>

      <div className="mt-8 space-y-2.5" data-reveal>
        {faqs.map((faq) => (
          <details key={faq.q} className="group rounded-2xl border border-white/55 bg-white/25 px-5 py-4 dark:border-white/10 dark:bg-white/5">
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

      <div className="glass-panel mt-8 rounded-3xl p-6 text-sm text-ink-muted">
        <p lang="en">
          Still stuck?{" "}
          <Link href={`/${locale}/contact`} className="font-semibold text-brand-700 underline">
            Contact support
          </Link>{" "}
          and include your account email and what you were doing when the issue occurred.
        </p>
      </div>
    </div>
  );
}
