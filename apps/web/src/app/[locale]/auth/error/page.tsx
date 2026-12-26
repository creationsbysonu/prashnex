import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Alert, Button } from "@prashnex/ui";
import { getDictionary, isLocale } from "@/i18n";
import { privatePageMetadata } from "@/lib/seo";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return privatePageMetadata(locale, "Sign-in error | Prashnex");
}

export default async function AuthErrorPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);

  return (
    <div className="page-container flex min-h-[70vh] max-w-lg flex-col justify-center py-16">
      <Alert tone="danger" title={dict.auth.errorTitle}>
        <p>{dict.auth.errorBody}</p>
      </Alert>
      <div className="mt-6 flex gap-3">
        <Link href={`/${locale}/sign-in`}>
          <Button>{dict.auth.tryAgain}</Button>
        </Link>
        <Link href={`/${locale}/contact`}>
          <Button variant="secondary">{dict.footer.contact}</Button>
        </Link>
      </div>
    </div>
  );
}
