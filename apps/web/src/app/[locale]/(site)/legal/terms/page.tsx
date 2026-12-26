import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Alert, Badge } from "@prashnex/ui";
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
    path: "/legal/terms",
    title: locale === "ne" ? "सेवा सर्तहरू | Prashnex" : "Terms of Service | Prashnex",
    description:
      locale === "ne"
        ? "प्रश्नेक्स प्रयोग गर्दा लागू हुने सेवा सर्तहरू: खाता, स्वीकार्य प्रयोग, सामग्री अधिकार, बिटा सेवा, शुल्क र जिम्मेवारीबारे स्पष्ट जानकारी।"
        : "Read the Prashnex terms of service for accounts, acceptable use, content rights, beta availability, fees, suspension and liability before using the platform.",
  });
}

export default async function TermsPage({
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
          { name: dict.footer.terms, path: "/legal/terms" },
        ])}
      />
      <Badge tone="neutral">{dict.footer.legal}</Badge>
      <h1 className="mt-4 text-4xl leading-[1.04] tracking-[-0.04em] text-ink sm:text-5xl" data-hero>{dict.footer.terms}</h1>
      <p className="mt-2 text-xs text-ink-muted">Draft · Effective date pending legal review</p>

      <div className="mt-5">
        <Alert tone="warning" title="Draft for legal review">
          These terms are a working draft prepared for Nepal-based legal review. They are not final
          and should not be relied on until published with a reviewed effective date and version.
        </Alert>
      </div>

      <div className="prose-legal mt-7 rounded-lg border border-line bg-surface p-6 sm:p-9" lang="en">
        <h2>1. The service</h2>
        <p>
          Prashnex provides MCQ practice, timed mock tests, explanations, and progress information
          for exam preparation. Content is educational and does not guarantee any examination
          result.
        </p>

        <h2>2. Accounts</h2>
        <p>
          Access currently requires a Google account with a verified email address. You are
          responsible for activity under your account and for keeping your device secure. Do not
          share access or attempt to take tests on behalf of another person.
        </p>

        <h2>3. Acceptable use</h2>
        <ul>
          <li>Do not scrape, copy, resell, or redistribute question content.</li>
          <li>Do not attempt to bypass timing, scoring, or access controls.</li>
          <li>Do not upload malicious files or interfere with the platform.</li>
          <li>Do not use automated tools to extract answer keys.</li>
        </ul>

        <h2>4. Content and intellectual property</h2>
        <p>
          Questions, explanations, and platform materials are owned by Prashnex or used with
          permission. Where a reference is provided, it identifies a source for further reading; it
          does not transfer rights.
        </p>

        <h2>5. Beta service and availability</h2>
        <p>
          The service is offered during a beta period. Features may change, and maintenance or
          network conditions may interrupt availability. We aim to preserve in-progress attempts but
          cannot promise uninterrupted access.
        </p>

        <h2>6. Fees</h2>
        <p>
          No fees are charged in this version. If paid plans are introduced, prices and terms will
          be published in NPR before purchase, and applicable taxes will be disclosed.
        </p>

        <h2>7. Suspension and termination</h2>
        <p>
          We may suspend accounts that breach these terms, compromise assessment integrity, or
          create security risk. You may delete your account from settings at any time.
        </p>

        <h2>8. Disclaimers and liability</h2>
        <p>
          The service is provided on an &ldquo;as is&rdquo; basis to the extent permitted by applicable
          law. Readiness indicators are estimates and must not be treated as predictions. Nothing in
          these terms excludes liability that cannot lawfully be excluded.
        </p>

        <h2>9. Governing law</h2>
        <p>
          These terms are intended to be governed by the laws of Nepal, subject to review and
          confirmation by qualified counsel.
        </p>

        <h2>10. Contact</h2>
        <p>Questions about these terms can be sent through the contact page.</p>
      </div>

      <p className="mt-6 text-xs leading-5 text-ink-muted" lang="ne">
        यो नेपाली अनुवाद तयार हुँदैछ र कानूनी समीक्षापछि मात्र लागू हुनेछ।
      </p>
    </div>
  );
}
