import Link from "next/link";
import { Button } from "@prashnex/ui";
import type { Dictionary } from "@/i18n";
import type { MeDto } from "@/lib/types";
import { AccountMenu } from "./account-menu";
import { ForumNavLink } from "./forum-nav-link";
import { Logo } from "./logo";
import { LocaleSwitcher } from "./locale-switcher";
import { NavLinks, type NavLink } from "./nav-links";
import { NotificationBell } from "./notification-bell";
import { PaletteSwitcher } from "./palette-switcher";

export function SiteHeader({
  locale,
  dict,
  user,
}: {
  locale: string;
  dict: Dictionary;
  user?: MeDto | null;
}) {
  const links: NavLink[] = [
    { href: `/${locale}/exams`, label: dict.nav.exams },
    { href: `/${locale}/daily`, label: dict.nav.daily },
    { href: `/${locale}/notes`, label: dict.nav.notes },
    { href: `/${locale}/vocab`, label: dict.nav.vocab },
    { href: `/${locale}/saved`, label: dict.nav.saved },
    { href: `/${locale}/notices`, label: dict.nav.notices },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-line/80 bg-page">
      <div className="page-container flex h-16 items-center justify-between gap-3 sm:gap-4">
        <Logo locale={locale} compactMobile={Boolean(user)} />

        <nav aria-label="Main navigation" className="hidden items-center gap-4 xl:flex xl:gap-5">
          <NavLinks links={links} variant="desktop" />
        </nav>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <ForumNavLink href={`/${locale}/forum`} label={dict.nav.forum} />
          {user ? <NotificationBell locale={locale} labels={dict.notifications} /> : null}
          <PaletteSwitcher labels={dict.palette} />
          <LocaleSwitcher locale={locale} label={dict.common.language} />
          {user ? (
            <AccountMenu
              locale={locale}
              name={user.displayName}
              email={user.email}
              labels={{
                menu: dict.account.menu,
                dashboard: dict.account.dashboard,
                progress: dict.account.progress,
                saved: dict.account.saved,
                myQuestions: dict.account.myQuestions,
                settings: dict.account.settings,
                signOut: dict.account.signOut,
              }}
            />
          ) : (
            <Link href={`/${locale}/sign-in`} className="hidden sm:inline-flex">
              <Button size="sm" variant="ghost">
                {dict.nav.signIn}
              </Button>
            </Link>
          )}
          <Link href={`/${locale}/practice`} className="hidden shrink-0 sm:inline-flex">
            <Button size="sm">{dict.nav.practice}</Button>
          </Link>
        </div>
      </div>

      <nav aria-label="Compact navigation" className="border-t border-line/60 xl:hidden">
        <div className="page-container flex items-center gap-2 py-1.5">
          <div className="no-scrollbar flex min-w-0 flex-1 items-center gap-1 overflow-x-auto">
            <NavLinks links={links} variant="compact" />
          </div>
          <Link href={`/${locale}/practice`} className="inline-flex shrink-0 sm:hidden">
            <Button size="sm">{dict.nav.practice}</Button>
          </Link>
        </div>
      </nav>
    </header>
  );
}
