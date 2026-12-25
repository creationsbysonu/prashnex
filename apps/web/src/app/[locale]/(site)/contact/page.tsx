import { notFound } from "next/navigation";
import { Card } from "@prashnex/ui";
import { getDictionary, isLocale } from "@/i18n";
import { ContactForm } from "@/components/contact-form";

export default async function ContactPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);

  return (
    <div className="page-container max-w-3xl py-12 sm:py-16">
      <p className="eyebrow">{dict.footer.contact}</p>
      <h1 className="mt-4 font-display text-4xl leading-[1.04] tracking-[-0.03em] text-ink sm:text-5xl">
        {dict.footer.contact}
      </h1>
      <p className="mt-3 max-w-xl text-sm leading-6 text-ink-muted" lang="en">
        Questions about content, your account, payments or a technical problem? Send a message
        below or write to us directly.
      </p>
      <p className="mt-4 text-sm" lang="en">
        <a
          href={`mailto:${dict.support.email}`}
          className="font-semibold text-ink underline decoration-brand-700/35 underline-offset-4 hover:decoration-brand-700"
        >
          {dict.support.email}
        </a>
      </p>

      <Card className="mt-8 p-6 sm:p-8">
        <ContactForm dict={dict} />
      </Card>

      <p className="mt-5 text-xs leading-5 text-ink-muted" lang="en">
        For urgent exam-day issues, include &ldquo;urgent&rdquo; in the subject of your follow-up
        email. Content corrections are reviewed by hand; we aim to respond within two working days
        during beta.
      </p>
    </div>
  );
}
