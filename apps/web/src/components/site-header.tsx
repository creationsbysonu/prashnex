import Link from "next/link";
import { Button, cn } from "@prashnex/ui";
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
  const links: Array<{ href: string; label: string; compactHidden?: boolean }> = [
    { href: `/${locale}/exams`, label: dict.nav.exams },
    { href: `/${locale}/vocab`, label: dict.nav.vocab },
    { href: `/${locale}/features`, label: dict.nav.features, compactHidden: true },
    { href: `/${locale}/pricing`, label: dict.nav.pricing },
    { href: `/${locale}/help`, label: dict.nav.help },
  ];

  return (
    <header className="sticky top-0 z-40 px-3 pt-3 sm:px-4 sm:pt-4">
      <div className="glass-panel-strong mx-auto w-full max-w-[80rem] rounded-[1.65rem]">
        <div className="flex h-14 items-center justify-between gap-2 px-3 sm:h-16 sm:gap-3 sm:px-5">
          <Logo locale={locale} />

          <nav aria-label="Main navigation" className="hidden items-center gap-0.5 lg:flex">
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

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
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
              <Link href={`/${locale}/sign-in`} className="inline-flex">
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

        <nav aria-label="Compact navigation" className="border-t border-line/50 lg:hidden">
          <div className="no-scrollbar flex items-center gap-0.5 overflow-x-auto px-2 py-1.5">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium text-ink-muted transition-colors hover:bg-white/45 hover:text-ink dark:hover:bg-white/5",
                  link.compactHidden && "hidden sm:inline-flex",
                )}
              >
                {link.label}
              </Link>
            ))}
          </div>
        </nav>
      </div>
    </header>
  );
}
