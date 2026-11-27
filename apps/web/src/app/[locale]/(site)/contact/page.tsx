import { notFound } from "next/navigation";
import { Badge, Card } from "@prashnex/ui";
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
      <Badge tone="brand">{dict.footer.contact}</Badge>
      <h1 className="mt-4 text-4xl leading-[1.04] tracking-[-0.04em] text-ink sm:text-5xl" data-hero>
        {dict.footer.contact}
      </h1>
      <p className="mt-3 max-w-xl text-sm leading-6 text-ink-muted" lang="en">
        Questions about content, your account, or a technical problem? Send us a message and we will
        respond by email.
      </p>

      <Card className="mt-7 p-6 sm:p-8" data-reveal>
        <ContactForm dict={dict} />
      </Card>

      <p className="mt-5 text-xs leading-5 text-ink-muted" lang="en">
        For urgent exam-day issues, include &ldquo;urgent&rdquo; in the subject of your follow-up email.
        Content corrections are reviewed by our content team; we aim to respond within two working
        days during beta.
      </p>
    </div>
  );
}
