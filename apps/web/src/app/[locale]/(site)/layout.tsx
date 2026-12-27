import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { SessionGuard } from "@/components/session-guard";
import { SiteMotion } from "@/components/motion/site-motion";
import { getDictionary, isLocale } from "@/i18n";
import { getSessionUser } from "@/lib/api";
import { notFound } from "next/navigation";

export default async function SiteLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);
  const user = await getSessionUser();

  return (
    <>
      <SiteHeader locale={locale} dict={dict} user={user} />
      {user ? <SessionGuard locale={locale} /> : null}
      <main id="main" className="flex-1">
        {children}
      </main>
      <SiteFooter locale={locale} dict={dict} user={user} />
      <SiteMotion />
    </>
  );
}
