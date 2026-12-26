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
    path: "/legal/privacy",
    title: locale === "ne" ? "गोपनीयता नीति | Prashnex" : "Privacy Policy | Prashnex",
    description:
      locale === "ne"
        ? "प्रश्नेक्सले कुन डाटा संकलन गर्छ, किन प्रयोग गर्छ, कति समय राख्छ र तपाईंका विकल्प के छन् भन्ने स्पष्ट गोपनीयता जानकारी पढ्नुहोस्।"
        : "Read how Prashnex collects, uses and retains account and preparation data, which analytics need consent, and the choices you have over your information.",
  });
}

export default async function PrivacyPage({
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
          { name: dict.footer.privacy, path: "/legal/privacy" },
        ])}
      />
      <Badge tone="neutral">{dict.footer.legal}</Badge>
      <h1 className="mt-4 text-4xl leading-[1.04] tracking-[-0.04em] text-ink sm:text-5xl" data-hero>{dict.footer.privacy}</h1>
      <p className="mt-2 text-xs text-ink-muted">Draft · Effective date pending legal review</p>

      <div className="mt-5">
        <Alert tone="warning" title="Draft for legal review">
          This privacy notice describes our current engineering practices. It is pending review by
          qualified Nepali counsel and is not a claim of compliance with any specific law.
        </Alert>
      </div>

      <div className="prose-legal mt-7 rounded-lg border border-line bg-surface p-6 sm:p-9" lang="en">
        <h2>What we collect</h2>
        <ul>
          <li>
            <strong>Account data:</strong> your Google account identifier, verified email, display
            name, and profile image URL.
          </li>
          <li>
            <strong>Preparation data:</strong> selected exams, target date, study goal, practice
            answers, test attempts, bookmarks, notes, and results.
          </li>
          <li>
            <strong>Technical data:</strong> session metadata, truncated browser information, hashed
            IP addresses, and request identifiers for security and reliability.
          </li>
          <li>
            <strong>Consent-gated analytics:</strong> pseudonymous product events only when you opt
            in.
          </li>
        </ul>

        <h2>What we do not collect</h2>
        <p>
          We do not request Gmail, Drive, or contacts access. We do not use webcams or microphones.
          We do not sell personal data. Mock tests may record disclosed integrity signals such as tab
          switches and disconnects when enabled.
        </p>

        <h2>How we use data</h2>
        <ul>
          <li>Provide practice, tests, scoring, explanations, and progress insights.</li>
          <li>Maintain session security and prevent abuse.</li>
          <li>Improve content quality and platform reliability.</li>
          <li>Respond to support requests and content reports.</li>
        </ul>

        <h2>Analytics consent</h2>
        <p>
          Essential security and service data is processed to operate the platform. Optional
          product analytics is off by default and can be enabled or disabled in settings or cookie
          preferences.
        </p>

        <h2>Retention</h2>
        <ul>
          <li>Raw analytics events: up to 24 months; aggregates may be retained longer.</li>
          <li>Expired sessions: purged within 90 days.</li>
          <li>Audit logs for privileged actions: up to 7 years.</li>
          <li>Deleted accounts: personal identifiers anonymised within 30 days.</li>
        </ul>

        <h2>Your choices</h2>
        <p>
          You can edit your profile and preferences, revoke sessions, enable or disable optional
          analytics, and delete your account from settings. Deletion anonymises your profile and
          signs you out everywhere. Some records may be retained without direct identifiers where
          required for security, integrity, or legal obligations.
        </p>

        <h2>Service providers</h2>
        <p>
          We use managed infrastructure, email, error tracking, and storage providers to operate the
          service. Access is limited to what is necessary, and providers are reviewed before
          production use. A production data-processing inventory will be published after legal
          review.
        </p>

        <h2>Contact</h2>
        <p>
          Privacy questions and data requests can be sent through the contact page. We will verify
          account ownership before acting on a request.
        </p>
      </div>

      <p className="mt-6 text-xs leading-5 text-ink-muted" lang="ne">
        यो नेपाली अनुवाद तयार हुँदैछ र कानूनी समीक्षापछि मात्र अन्तिम हुनेछ।
      </p>
    </div>
  );
}
