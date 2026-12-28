"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Alert, Button, Input, Label } from "@prashnex/ui";
import { ApiError, apiFetch } from "@/lib/client";
import { showRouteRipple } from "@/lib/route-ripple";
import type { Dictionary, Locale } from "@/i18n";

interface DevSignInResponse {
  userId: string;
  onboardingCompleted: boolean;
  locale: "en" | "ne";
}

export function SignInForm({
  dict,
  locale,
  notice,
}: {
  dict: Dictionary;
  locale: Locale;
  notice?: string | null;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requested = searchParams.get("returnTo");
  const returnTo =
    requested && requested.startsWith("/") && !requested.startsWith("//")
      ? requested
      : `/${locale}/dashboard`;
  const [email, setEmail] = useState("learner@prashnex.dev");
  const [displayName, setDisplayName] = useState("Sita Sharma");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function devSignIn(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      const result = await apiFetch<DevSignInResponse>("/auth/dev/sign-in", {
        method: "POST",
        body: JSON.stringify({ email, displayName }),
      });
      const destination = result.onboardingCompleted
        ? returnTo
        : `/${result.locale}/onboarding`;
      showRouteRipple();
      router.push(destination);
      router.refresh();
    } catch (caught) {
      setError(
        caught instanceof ApiError && caught.status === 404
          ? "Development sign-in is disabled on this environment."
          : dict.auth.errorBody,
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="w-full max-w-md text-center">
      {notice ? (
        <div className="mb-6 text-left">
          <Alert tone="warning" title={notice} />
        </div>
      ) : null}
      <h1 className="text-4xl leading-[1.05] tracking-[-0.04em] text-ink">{dict.auth.title}</h1>
      <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-ink-muted">{dict.auth.subtitle}</p>

      <a
        href={`/api/v1/auth/google/start?returnTo=${encodeURIComponent(returnTo)}`}
        className="mt-8 flex h-11 w-full items-center justify-center gap-3 rounded-md border border-line bg-surface px-5 text-sm font-semibold text-ink transition-colors hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2 focus-visible:ring-offset-page"
      >
        <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true">
          <path
            fill="#4285F4"
            d="M21.6 12.23c0-.68-.06-1.36-.19-2.02H12v3.83h5.39a4.6 4.6 0 0 1-2 3.02v2.5h3.23c1.89-1.74 2.98-4.3 2.98-7.33Z"
          />
          <path
            fill="#34A853"
            d="M12 22c2.7 0 4.96-.9 6.62-2.44l-3.23-2.5c-.9.6-2.05.95-3.39.95-2.6 0-4.8-1.76-5.59-4.12H3.07v2.58A10 10 0 0 0 12 22Z"
          />
          <path fill="#FBBC05" d="M6.41 13.89a6 6 0 0 1 0-3.78V7.53H3.07a10 10 0 0 0 0 8.94l3.34-2.58Z" />
          <path
            fill="#EA4335"
            d="M12 5.99c1.47 0 2.79.51 3.83 1.5l2.86-2.86A9.6 9.6 0 0 0 12 2a10 10 0 0 0-8.93 5.53l3.34 2.58C7.2 7.75 9.4 5.99 12 5.99Z"
          />
        </svg>
        {dict.auth.google}
      </a>
      <p className="mt-2 text-center text-xs text-ink-muted">{dict.auth.googleNote}</p>

      <p className="mt-6 text-center text-xs leading-5 text-ink-muted">{dict.auth.privacyNote}</p>

      {process.env.NODE_ENV !== "production" ? (
        <details className="mt-8 rounded-2xl border border-dashed border-line/70 bg-white/25 p-4 text-left dark:bg-white/5">
          <summary className="cursor-pointer text-xs font-semibold text-ink-muted">
            {dict.auth.devTitle}
          </summary>
          <p className="mt-2 text-xs leading-5 text-ink-muted">{dict.auth.devBody}</p>
          <form className="mt-3 space-y-3" onSubmit={devSignIn}>
            <div>
              <Label htmlFor="dev-email">{dict.auth.devEmail}</Label>
              <Input
                id="dev-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </div>
            <div>
              <Label htmlFor="dev-name">{dict.auth.devName}</Label>
              <Input
                id="dev-name"
                value={displayName}
                onChange={(event) => setDisplayName(event.target.value)}
              />
            </div>
            {error ? <Alert tone="danger" title={error} /> : null}
            <Button
              type="submit"
              variant="secondary"
              fullWidth
              loading={pending}
              loadingLabel={dict.common.loading}
            >
              {dict.auth.devSubmit}
            </Button>
          </form>
        </details>
      ) : null}
    </div>
  );
}
