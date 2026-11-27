import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getDictionary, isLocale } from "@/i18n";
import { SignInForm } from "@/components/sign-in-form";

export default async function SignInPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);

  return (
    <div className="page-container flex min-h-[70vh] items-center justify-center py-14">
      <Suspense fallback={<p className="text-sm text-ink-muted">{dict.common.loading}</p>}>
        <SignInForm dict={dict} locale={locale} />
      </Suspense>
    </div>
  );
}
