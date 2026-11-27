import { notFound } from "next/navigation";
import { isLocale } from "@/i18n";
import { SettingsView } from "@/components/settings-view";

export default async function SettingsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <SettingsView locale={locale} />;
}
