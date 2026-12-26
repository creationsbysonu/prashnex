import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/i18n";
import { OnboardingWizard } from "@/components/onboarding-wizard";
import { privatePageMetadata } from "@/lib/seo";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return privatePageMetadata(locale, "Account setup | Prashnex");
}

export default async function OnboardingPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  return (
    <div className="flex min-h-[80vh] items-center justify-center px-4 py-12">
      <OnboardingWizard initialLocale={locale} />
    </div>
  );
}
