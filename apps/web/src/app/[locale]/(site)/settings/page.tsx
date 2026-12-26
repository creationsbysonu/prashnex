import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/i18n";
import { SettingsView } from "@/components/settings-view";
import { privatePageMetadata } from "@/lib/seo";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return privatePageMetadata(locale, "Settings | Prashnex");
}

export default async function SettingsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <SettingsView locale={locale} />;
}
