import { notFound } from "next/navigation";
import { isLocale } from "@/i18n";
import { OnboardingWizard } from "@/components/onboarding-wizard";

export default async function OnboardingPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  return (
    <div className="hero-glow flex min-h-[80vh] items-center justify-center px-4 py-12">
      <OnboardingWizard initialLocale={locale} />
    </div>
  );
}
