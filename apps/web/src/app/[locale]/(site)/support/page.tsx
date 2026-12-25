import { notFound } from "next/navigation";
import { getDictionary, isLocale } from "@/i18n";
import { SupportNote } from "@/components/support-note";

export default async function SupportPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);

  return <SupportNote dict={dict} />;
}
