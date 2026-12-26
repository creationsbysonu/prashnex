import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Card } from "@prashnex/ui";
import { getDictionary, isLocale } from "@/i18n";
import { ContactForm } from "@/components/contact-form";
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
    path: "/contact",
    title: locale === "ne" ? "सम्पर्क र सहयोग | Prashnex" : "Contact Prashnex | Support & Feedback",
    description:
      locale === "ne"
        ? "प्रश्न, सामग्री सुधार, खाता समस्या वा प्राविधिक समस्याका लागि प्रश्नेक्स टिमलाई सन्देश पठाउनुहोस्। हामी बिटाको समयमा दुई कार्यदिनभित्र जवाफ दिने प्रयास गर्छौं।"
        : "Contact the Prashnex team for content corrections, account help or technical problems. Send a message or email us. We reply within two working days during beta.",
  });
}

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
      <JsonLd
        data={breadcrumbJsonLd(locale, [
          homeBreadcrumb(locale),
          { name: dict.footer.contact, path: "/contact" },
        ])}
      />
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
