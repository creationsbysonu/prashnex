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
    path: "/legal/cookies",
    title: locale === "ne" ? "कुकी नीति | Prashnex" : "Cookie Policy | Prashnex",
    description:
      locale === "ne"
        ? "प्रश्नेक्समा प्रयोग हुने आवश्यक कुकी र ऐच्छिक एनालिटिक्स कुकीबारे जान्नुहोस्, र आफ्नो अनुमति कसरी नियन्त्रण गर्ने भन्ने स्पष्ट विवरण पाउनुहोस्।"
        : "Learn which cookies Prashnex uses to keep you signed in, how optional analytics consent works, and how you can control or withdraw your choice at any time.",
  });
}

export default async function CookiesPage({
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
          { name: dict.footer.cookies, path: "/legal/cookies" },
        ])}
      />
      <Badge tone="neutral">{dict.footer.legal}</Badge>
      <h1 className="mt-4 text-4xl leading-[1.04] tracking-[-0.04em] text-ink sm:text-5xl" data-hero>
        {dict.footer.cookies}
      </h1>
      <p className="mt-2 text-sm text-ink-muted" lang="en">
        Control optional analytics and review the cookies required to keep you signed in.
      </p>

      <div className="mt-7 space-y-3">
        <Card className="p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-xl text-ink" lang="en">
                Essential cookies
              </h2>
              <p className="mt-1 max-w-lg text-sm leading-6 text-ink-muted" lang="en">
                Required for authentication and security. These cannot be disabled while you are
                signed in. The session cookie is HTTP-only and stores an opaque token, never your
                profile or answers.
              </p>
            </div>
            <Badge tone="success">Always on</Badge>
          </div>
          <ul className="mt-3 space-y-1 text-xs text-ink-muted" lang="en">
            <li>
              <code>px_session</code> — signed-in session, 30 days.
            </li>
            <li>
              <code>px_oauth</code> — short-lived sign-in transaction, 10 minutes.
            </li>
            <li>
              <code>px_locale</code> — language preference, 1 year.
            </li>
          </ul>
        </Card>

        <Card className="p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-xl text-ink" lang="en">
                Optional product analytics
              </h2>
              <p className="mt-1 max-w-lg text-sm leading-6 text-ink-muted" lang="en">
                Off by default. When enabled, we record pseudonymous interaction events such as
                practice started or test completed to improve the product. No advertising profiles
                are created.
              </p>
            </div>
            <Badge tone="neutral">Optional</Badge>
          </div>
          <p className="mt-3 text-sm text-ink-muted" lang="en">
            Manage this any time in settings. Changes apply to future events.
          </p>
        </Card>
      </div>

      <div className="mt-7 flex flex-wrap gap-3">
        <Link href={`/${locale}/settings`}>
          <Button>{dict.footer.cookies}</Button>
        </Link>
        <Link href={`/${locale}/legal/privacy`}>
          <Button variant="secondary">{dict.footer.privacy}</Button>
        </Link>
      </div>
    </div>
  );
}
