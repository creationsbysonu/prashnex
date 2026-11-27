import { notFound } from "next/navigation";
import { getDictionary, isLocale } from "@/i18n";
import { TestRunner } from "@/components/test-runner";

export default async function PracticeSessionPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);

  return <TestRunner attemptId={id} locale={locale} dict={dict} />;
}
