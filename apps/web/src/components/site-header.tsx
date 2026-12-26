import Link from "next/link";
import { Button } from "@prashnex/ui";
import type { Dictionary } from "@/i18n";
import type { MeDto } from "@/lib/types";
import { AccountMenu } from "./account-menu";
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
    { href: `/${locale}/notes`, label: dict.nav.notes },
    { href: `/${locale}/vocab`, label: dict.nav.vocab },
    { href: `/${locale}/saved`, label: dict.nav.saved },
    { href: `/${locale}/notices`, label: dict.nav.notices },
    { href: `/${locale}/features`, label: dict.nav.features, compactHidden: true },
    { href: `/${locale}/pricing`, label: dict.nav.pricing },
    { href: `/${locale}/help`, label: dict.nav.help },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-line/80 bg-page">
      <div className="page-container flex h-16 items-center justify-between gap-4">
        <Logo locale={locale} />

        <nav aria-label="Main navigation" className="hidden items-center gap-6 lg:flex">
          <NavLinks links={links} variant="desktop" />
        </nav>

        <div className="flex shrink-0 items-center gap-2">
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
          <Link href={`/${locale}/practice`} className="inline-flex shrink-0">
            <Button size="sm">{dict.nav.practice}</Button>
          </Link>
        </div>
      </div>

      <nav aria-label="Compact navigation" className="border-t border-line/60 lg:hidden">
        <div className="no-scrollbar page-container flex items-center gap-1 overflow-x-auto py-1.5">
          <NavLinks links={links} variant="compact" />
        </div>
      </nav>
    </header>
  );
}
