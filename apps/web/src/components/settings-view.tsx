"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Alert, Badge, Button, Card, Input, Label } from "@prashnex/ui";
import { cn } from "@prashnex/ui";
import { ApiError, apiFetch, setLocaleCookie } from "@/lib/client";
import { formatDate, getDictionary, type Locale } from "@/i18n";
import type { MeDto, SessionDto } from "@/lib/types";
import { PalettePicker } from "./palette-switcher";
import {
  applyThemePreference,
  isThemePreference,
  resolveThemeDark,
  THEME_EVENT,
  type ThemePreference,
} from "@/lib/theme";
import { originFromElement, readActivePalette, runThemeRipple } from "@/lib/theme-ripple";

export function SettingsView({ locale }: { locale: Locale }) {
  const router = useRouter();
  const [dict, setDict] = useState(() => getDictionary(locale));
  const [me, setMe] = useState<MeDto | null>(null);
  const [sessions, setSessions] = useState<SessionDto[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [language, setLanguage] = useState<Locale>(locale);
  const [theme, setTheme] = useState<ThemePreference>("system");
  const [goal, setGoal] = useState(300);
  const [consent, setConsent] = useState(false);
  const [deletePending, setDeletePending] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [meData, sessionData] = await Promise.all([
          apiFetch<MeDto>("/users/me"),
          apiFetch<{ sessions: SessionDto[] }>("/auth/sessions"),
        ]);
        if (!active) return;
        setMe(meData);
        setLanguage(meData.locale);
        setDict(getDictionary(meData.locale));
        setTheme(meData.theme);
        applyThemePreference(meData.theme);
        setGoal(meData.weeklyGoalMinutes);
        setConsent(meData.analyticsConsent);
        setSessions(sessionData.sessions);
      } catch (caught) {
        if (!active) return;
        if (caught instanceof ApiError && caught.status === 401) {
          router.replace(`/${locale}/sign-in?returnTo=/${locale}/settings`);
          return;
        }
        setError(dict.settings.loadError);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    function onThemeChange(event: Event) {
      const next = (event as CustomEvent<ThemePreference>).detail;
      if (isThemePreference(next)) setTheme(next);
    }
    window.addEventListener(THEME_EVENT, onThemeChange);
    return () => window.removeEventListener(THEME_EVENT, onThemeChange);
  }, []);

  function chooseTheme(next: ThemePreference, origin?: { x: number; y: number }) {
    runThemeRipple({
      palette: readActivePalette(),
      dark: resolveThemeDark(next),
      origin,
      apply: () => {
        applyThemePreference(next);
        setTheme(next);
      },
    });
  }

  async function save() {
    setSaving(true);
    setSaved(false);
    setError(null);
    try {
      await apiFetch<MeDto>("/users/me/preferences", {
        method: "PATCH",
        body: JSON.stringify({
          locale: language,
          theme,
          analyticsConsent: consent,
        }),
      });
      await apiFetch<MeDto>("/users/me/goal", {
        method: "PATCH",
        body: JSON.stringify({ weeklyGoalMinutes: Math.max(30, Math.min(2400, goal)) }),
      });
      setLocaleCookie(language);
      setSaved(true);
      if (language !== locale) {
        router.push(`/${language}/settings`);
      }
      router.refresh();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : dict.common.error);
    } finally {
      setSaving(false);
    }
  }

  async function revokeSession(sessionId: string) {
    try {
      await apiFetch(`/auth/sessions/${sessionId}`, { method: "DELETE" });
      setSessions((current) => current.filter((session) => session.id !== sessionId));
    } catch {
      setError(dict.common.error);
    }
  }

  async function logoutAll() {
    try {
      await apiFetch("/auth/logout-all", { method: "POST", body: JSON.stringify({}) });
      router.push(`/${locale}/sign-in`);
      router.refresh();
    } catch {
      setError(dict.common.error);
    }
  }

  async function deleteAccount() {
    if (!window.confirm(dict.settings.deleteConfirm)) return;
    setDeletePending(true);
    try {
      await apiFetch("/users/me", { method: "DELETE" });
      router.push(`/${locale}/sign-in`);
      router.refresh();
    } catch {
      setError(dict.common.error);
      setDeletePending(false);
    }
  }

  if (error && !me) {
    return (
      <div className="page-container py-12">
        <Alert tone="danger" title={error} />
      </div>
    );
  }

  if (!me) {
    return (
      <div className="page-container py-16 text-center text-sm text-ink-muted" role="status">
        {dict.common.loading}
      </div>
    );
  }

  return (
    <div className="page-container max-w-3xl py-12 sm:py-16">
      <h1 className="mt-4 text-4xl leading-[1.04] tracking-[-0.04em] text-ink sm:text-5xl">{dict.settings.title}</h1>
      <p className="mt-3 text-sm text-ink-muted">
        {me.displayName} · {me.email}
      </p>

      {saved ? (
        <div className="mt-5">
          <Alert tone="success" title={dict.settings.saved} />
        </div>
      ) : null}
      {error ? (
        <div className="mt-5">
          <Alert tone="danger" title={error} />
        </div>
      ) : null}

      <Card className="mt-7 p-6 sm:p-8">
        <h2 className="font-display text-xl text-ink">{dict.settings.profileTitle}</h2>
        <p className="mt-1 text-sm text-ink-muted">{dict.settings.profileBody}</p>

        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <div>
            <Label htmlFor="language">{dict.settings.language}</Label>
            <select
              id="language"
              value={language}
              onChange={(event) => setLanguage(event.target.value as Locale)}
              className="h-10 w-full rounded-md border border-line bg-surface px-3 text-sm text-ink focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-600"
            >
              <option value="en">English</option>
              <option value="ne">नेपाली</option>
            </select>
          </div>

          <div>
            <span className="mb-1.5 block text-sm font-medium text-ink">{dict.settings.theme}</span>
            <div className="flex gap-1.5">
              {(["system", "light", "dark"] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={(event) =>
                    chooseTheme(option, originFromElement(event.currentTarget))
                  }
                  aria-pressed={theme === option}
                  className={cn(
                    "h-10 flex-1 rounded-full border text-xs font-semibold transition-colors",
                    theme === option
                      ? "border-brand-700 bg-brand-700 text-white"
                      : "border-line/70 text-ink-muted hover:bg-white/40 dark:hover:bg-white/5",
                  )}
                >
                  {option === "system"
                    ? dict.settings.themeSystem
                    : option === "light"
                      ? dict.settings.themeLight
                      : dict.settings.themeDark}
                </button>
              ))}
            </div>
          </div>

          <div className="sm:col-span-2">
            <span className="mb-1.5 block text-sm font-medium text-ink">{dict.palette.label}</span>
            <PalettePicker labels={dict.palette} />
            <p className="mt-1.5 text-xs text-ink-muted">{dict.settings.paletteNote}</p>
          </div>

          <div>
            <Label htmlFor="goal">{dict.settings.goal}</Label>
            <Input
              id="goal"
              type="number"
              min={30}
              max={2400}
              step={30}
              value={goal}
              onChange={(event) => setGoal(Number(event.target.value))}
            />
          </div>

          <label className="flex items-start gap-3 rounded-2xl border border-line/60 bg-white/25 p-4 dark:bg-white/5">
            <input
              type="checkbox"
              checked={consent}
              onChange={(event) => setConsent(event.target.checked)}
              className="mt-0.5 size-4 rounded border-line text-brand-600 focus-visible:ring-brand-500"
            />
            <span>
              <span className="block text-sm font-medium text-ink">{dict.settings.consent}</span>
              <span className="mt-0.5 block text-xs leading-5 text-ink-muted">
                {dict.settings.consentBody}
              </span>
            </span>
          </label>
        </div>

        <div className="mt-5 flex items-center gap-3">
          <Button onClick={save} disabled={saving}>
            {saving ? dict.common.loading : dict.settings.save}
          </Button>
          {saved ? <span className="text-xs text-success-700">{dict.settings.saved}</span> : null}
        </div>
      </Card>

      <Card className="mt-5 p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-xl text-ink">{dict.settings.sessionsTitle}</h2>
            <p className="mt-1 text-sm text-ink-muted">{dict.settings.sessionsBody}</p>
          </div>
          <Button variant="secondary" size="sm" onClick={logoutAll}>
            {dict.settings.logoutAll}
          </Button>
        </div>

        <ul className="mt-4 divide-y divide-line/55">
          {sessions.map((session) => (
            <li key={session.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div>
                <p className="text-sm text-ink">
                  {session.userAgent?.slice(0, 60) || "Unknown device"}{" "}
                  {session.current ? <Badge tone="success">{dict.settings.current}</Badge> : null}
                </p>
                <p className="text-xs text-ink-muted">
                  {formatDate(session.lastSeenAt, locale)} · expires{" "}
                  {formatDate(session.expiresAt, locale)}
                </p>
              </div>
              {!session.current ? (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => revokeSession(session.id)}
                  aria-label={`${dict.settings.revoke} ${session.userAgent ?? ""}`}
                >
                  {dict.settings.revoke}
                </Button>
              ) : null}
            </li>
          ))}
        </ul>
      </Card>

      <Card className="mt-5 border-danger-700/20 p-6 sm:p-8">
        <h2 className="font-display text-xl text-danger-700 dark:text-danger-500">{dict.settings.deleteTitle}</h2>
        <p className="mt-1 text-sm leading-6 text-ink-muted">{dict.settings.deleteBody}</p>
        <div className="mt-4">
          <Button variant="danger" size="sm" onClick={deleteAccount} disabled={deletePending}>
            {deletePending ? dict.common.loading : dict.settings.deleteAction}
          </Button>
        </div>
      </Card>
    </div>
  );
}
