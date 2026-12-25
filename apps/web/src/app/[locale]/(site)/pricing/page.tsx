import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, Button, Card } from "@prashnex/ui";
import { getDictionary, isLocale } from "@/i18n";

export default async function PricingPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);

  return (
    <div className="page-container max-w-4xl py-12 sm:py-16">
      <Badge tone="accent">{dict.nav.pricing}</Badge>
      <h1 className="mt-4 text-4xl leading-[1.04] tracking-[-0.04em] text-ink sm:text-5xl" data-hero>
        {dict.common.free}
      </h1>
      <p className="mt-3 max-w-2xl text-base leading-7 text-ink-muted" lang="en">
        Prashnex is free during our beta. We will publish paid plans, prices in NPR, and what each
        plan includes before any payment is requested. Nothing on this page is a commitment to a
        future price.
      </p>

      <div className="mt-8 grid gap-4 md:grid-cols-2" data-reveal>
        <Card className="border-brand-300 p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-ink">Beta access</h2>
            <Badge tone="success">{dict.common.free}</Badge>
          </div>
          <p className="mt-2 text-sm text-ink-muted" lang="en">
            Everything needed to prepare: full catalog, practice, and mocks.
          </p>
          <ul className="mt-4 space-y-2 text-sm text-ink-muted" lang="en">
            {[
              "All published exams and topics",
              "Unlimited practice and mock attempts during beta",
              "Timed tests, results, explanations, and references",
              "Progress analytics and recommendations",
              "English and Nepali interface",
            ].map((item) => (
              <li key={item} className="flex gap-2">
                <span className="text-ink-muted" aria-hidden="true">—</span>
                {item}
              </li>
            ))}
          </ul>
          <Link href={`/${locale}/exams`} className="mt-6 inline-flex">
            <Button>{dict.landing.ctaPrimary}</Button>
          </Link>
        </Card>

        <Card className="p-6">
          <h2 className="text-lg font-semibold text-ink">Planned later</h2>
          <p className="mt-2 text-sm text-ink-muted" lang="en">
            Future plans may include advanced analytics, additional mock series, and institution
            support. None of these are active or purchasable today.
          </p>
          <ul className="mt-4 space-y-2 text-sm text-ink-muted" lang="en">
            <li>· Subscription billing in NPR</li>
            <li>· Exam-series packs</li>
            <li>· Institution and classroom features</li>
          </ul>
          <p className="mt-6 rounded-md border border-line bg-surface-muted px-4 py-3 text-xs leading-5 text-ink-muted" lang="en">
            No card details are collected in this version. Prices and terms will be announced and
            reviewed before launch.
          </p>
        </Card>
      </div>
    </div>
  );
}
