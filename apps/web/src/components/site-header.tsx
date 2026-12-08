import Link from "next/link";
import { Button } from "@prashnex/ui";
import type { Dictionary } from "@/i18n";
import type { MeDto } from "@/lib/types";
import { AccountMenu } from "./account-menu";
import { Logo } from "./logo";
import { LocaleSwitcher } from "./locale-switcher";

export function SiteHeader({
  locale,
  dict,
  user,
}: {
  locale: string;
  dict: Dictionary;
  user?: MeDto | null;
}) {
  const links = [
    { href: `/${locale}/exams`, label: dict.nav.exams },
    { href: `/${locale}/features`, label: dict.nav.features },
    { href: `/${locale}/pricing`, label: dict.nav.pricing },
    { href: `/${locale}/help`, label: dict.nav.help },
  ];

  return (
    <header className="sticky top-0 z-40 px-3 pt-3 sm:px-4 sm:pt-4">
      <div className="glass-panel-strong mx-auto w-full max-w-[80rem] overflow-hidden rounded-[1.65rem]">
        <div className="flex h-14 items-center justify-between gap-3 px-3 sm:h-16 sm:px-5">
          <Logo locale={locale} />

          <nav aria-label="Main navigation" className="hidden items-center gap-0.5 md:flex">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="rounded-full px-3.5 py-2 text-[13px] font-medium text-ink-muted transition-colors hover:bg-white/45 hover:text-ink dark:hover:bg-white/5"
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2">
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
            <Link href={`/${locale}/practice`}>
              <Button size="sm">{dict.nav.practice}</Button>
            </Link>
          </div>
        </div>

        <nav
          aria-label="Mobile navigation"
          className="border-t border-line/50 md:hidden"
        >
          <div className="flex items-center gap-0.5 overflow-x-auto px-2 py-1.5">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium text-ink-muted transition-colors hover:bg-white/45 hover:text-ink dark:hover:bg-white/5"
              >
                {link.label}
              </Link>
            ))}
            <Link
              href={user ? `/${locale}/dashboard` : `/${locale}/sign-in`}
              className="whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium text-brand-800 hover:bg-white/45 dark:text-brand-200 dark:hover:bg-white/5 sm:hidden"
            >
              {user ? dict.account.dashboard : dict.nav.signIn}
            </Link>
          </div>
        </nav>
      </div>
    </header>
  );
}
