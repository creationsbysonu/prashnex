import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { getDictionary, isLocale } from "@/i18n";
import { getSessionUser } from "@/lib/api";
import { SignInForm } from "@/components/sign-in-form";
import { privatePageMetadata } from "@/lib/seo";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return privatePageMetadata(locale, "Sign in | Prashnex");
}

export default async function SignInPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ returnTo?: string; reason?: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);

  const { reason } = await searchParams;
  const user = await getSessionUser();
  if (user) {
    const { returnTo } = await searchParams;
    const destination =
      returnTo && returnTo.startsWith("/") && !returnTo.startsWith("//")
        ? returnTo
        : `/${locale}/${user.onboardingCompleted ? "dashboard" : "onboarding"}`;
    redirect(destination);
  }

  return (
    <div className="page-container flex min-h-[70vh] items-center justify-center py-14">
      <Suspense fallback={<p className="text-sm text-ink-muted">{dict.common.loading}</p>}>
        <SignInForm
          dict={dict}
          locale={locale}
          notice={reason === "session_expired" ? dict.auth.sessionExpired : null}
        />
      </Suspense>
    </div>
  );
}
