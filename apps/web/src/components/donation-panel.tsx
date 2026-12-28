"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Alert, Button, Input, Label } from "@prashnex/ui";
import type { Dictionary, Locale } from "@/i18n";
import { t } from "@/i18n";
import { ApiError, apiFetch } from "@/lib/client";
import { showRouteRipple } from "@/lib/route-ripple";
import { originFromElement } from "@/lib/theme-ripple";
import { ElasticDots } from "@/components/motion/study-loader";
import {
  PAYMENT_PROVIDER_ORDER,
  PAYMENT_PROVIDERS,
  type LocalPaymentProviderId,
} from "./payment-logos";

type LocalProviderId = LocalPaymentProviderId;

interface DonationOptionsDto {
  currency: string;
  minAmount: number;
  maxAmount: number;
  presets: number[];
  providers: Array<{ id: LocalProviderId; available: boolean }>;
  international: { provider: string; comingSoon: boolean };
}

interface DonationStartDto {
  id: string;
  provider: LocalProviderId;
  kind: "form" | "redirect";
  action?: string;
  fields?: Record<string, string>;
  url?: string;
}

export interface DonationResult {
  status: "success" | "failed";
  provider?: string;
}

const FALLBACK_MIN = 10;
const FALLBACK_MAX = 50_000;
const FALLBACK_PRESETS = [50, 100, 250, 500, 1000];

function providerName(id: string | undefined): string {
  if (id === "esewa" || id === "khalti" || id === "connectips") {
    return PAYMENT_PROVIDERS[id].name;
  }
  return "online";
}

export function DonationPanel({
  labels,
  locale,
  result,
}: {
  labels: Dictionary["support"];
  locale: Locale;
  result?: DonationResult;
}) {
  const [options, setOptions] = useState<DonationOptionsDto | null>(null);
  const [optionsError, setOptionsError] = useState(false);
  const [provider, setProvider] = useState<LocalProviderId>("esewa");
  const [amountText, setAmountText] = useState("100");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const min = options?.minAmount ?? FALLBACK_MIN;
  const max = options?.maxAmount ?? FALLBACK_MAX;
  const presets = options?.presets ?? FALLBACK_PRESETS;

  useEffect(() => {
    let active = true;
    apiFetch<DonationOptionsDto>("/donations/options")
      .then((data) => {
        if (!active) return;
        setOptions(data);
        const firstAvailable = data.providers.find((item) => item.available);
        if (firstAvailable) setProvider(firstAvailable.id);
      })
      .catch(() => {
        if (active) setOptionsError(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const selected = options?.providers.find((item) => item.id === provider);
  const anyAvailable = options?.providers.some((item) => item.available) ?? false;
  const selectedName = providerName(provider);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const amount = Number(amountText);
    if (!Number.isInteger(amount) || amount < min || amount > max) {
      setError(t(labels.amountInvalid, { min: String(min), max: String(max) }));
      return;
    }
    if (!selected?.available) return;
    setPending(true);
    const submitter = (event.nativeEvent as SubmitEvent).submitter ?? event.currentTarget;
    const origin = originFromElement(submitter);
    try {
      const started = await apiFetch<DonationStartDto>("/donations", {
        method: "POST",
        body: JSON.stringify({ amountNpr: amount, provider, locale }),
      });
      if (started.kind === "redirect" && started.url) {
        showRouteRipple(origin);
        window.location.assign(started.url);
        return;
      }
      if (started.kind === "form" && started.action && started.fields) {
        const form = document.createElement("form");
        form.method = "POST";
        form.action = started.action;
        form.style.display = "none";
        for (const [name, value] of Object.entries(started.fields)) {
          const field = document.createElement("input");
          field.type = "hidden";
          field.name = name;
          field.value = value;
          form.appendChild(field);
        }
        document.body.appendChild(form);
        showRouteRipple(origin);
        form.submit();
        return;
      }
      setError(labels.startError);
      setPending(false);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : labels.startError);
      setPending(false);
    }
  }

  return (
    <div className="rounded-lg border border-line bg-surface p-6 sm:p-7">
      <h2 className="font-display text-2xl leading-tight tracking-[-0.02em] text-ink">
        {labels.donateTitle}
      </h2>
      <p className="mt-2 max-w-md text-sm leading-6 text-ink-muted">{labels.donateIntro}</p>

      {result ? (
        <div className="mt-4">
          {result.status === "success" ? (
            <Alert tone="success" title={labels.successTitle}>
              {t(labels.successBody, { provider: providerName(result.provider) })}
            </Alert>
          ) : (
            <Alert tone="danger" title={labels.failedTitle}>
              {labels.failedBody}
            </Alert>
          )}
        </div>
      ) : null}

      <form onSubmit={submit} className="mt-5 space-y-5" noValidate>
        <div>
          <Label htmlFor="donation-amount">{labels.amountLabel}</Label>
          <div
            role="group"
            aria-label={labels.presetsAria}
            className="flex flex-wrap gap-2"
          >
            {presets.map((preset) => {
              const active = Number(amountText) === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setAmountText(String(preset))}
                  className={
                    active
                      ? "h-9 rounded-md border border-brand-700 bg-brand-800 px-3 text-xs font-semibold text-white"
                      : "h-9 rounded-md border border-line bg-surface px-3 text-xs font-semibold text-ink transition-colors hover:border-brand-700"
                  }
                >
                  {labels.currencyShort} {preset}
                </button>
              );
            })}
          </div>
          <div className="mt-3 flex items-center gap-2">
            <span className="text-sm font-semibold text-ink-muted">{labels.currencyShort}</span>
            <Input
              id="donation-amount"
              type="number"
              inputMode="numeric"
              min={min}
              max={max}
              step={1}
              value={amountText}
              onChange={(event) => setAmountText(event.target.value)}
              className="max-w-[160px]"
            />
          </div>
          <p className="mt-1.5 text-[11px] leading-5 text-ink-muted">
            {t(labels.amountHint, { min: String(min), max: String(max) })}
          </p>
        </div>

        <div>
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
            {labels.localTitle}
          </p>
          <p className="mt-1 text-xs leading-5 text-ink-muted">{labels.localNote}</p>

          {optionsError ? (
            <div className="mt-3">
              <Alert tone="warning" title={labels.optionsError} />
            </div>
          ) : !options ? (
            <p className="mt-3 flex items-center gap-2 text-xs text-ink-muted">
              <ElasticDots />
              {labels.loadingOptions}
            </p>
          ) : (
            <div role="radiogroup" aria-label={labels.localTitle} className="mt-3 grid gap-2 sm:grid-cols-3">
              {PAYMENT_PROVIDER_ORDER.map((id) => {
                const item = PAYMENT_PROVIDERS[id];
                const state = options.providers.find((entry) => entry.id === id);
                const available = state?.available ?? false;
                const active = provider === id;
                return (
                  <button
                    key={id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    aria-label={item.name}
                    disabled={!available || pending}
                    onClick={() => setProvider(id)}
                    className={
                      active && available
                        ? "flex flex-col items-start gap-1.5 rounded-md border-2 border-brand-700 bg-brand-50 px-2.5 py-2.5 text-left dark:bg-brand-700/15"
                        : "flex flex-col items-start gap-1.5 rounded-md border border-line bg-surface px-2.5 py-2.5 text-left transition-colors hover:border-brand-700 disabled:cursor-not-allowed disabled:opacity-55 disabled:hover:border-line"
                    }
                  >
                    <span className="flex h-8 w-full items-center justify-center rounded-md bg-white px-2 ring-1 ring-black/5">
                      <img
                        src={item.src}
                        alt=""
                        width={item.width}
                        height={item.height}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-auto max-w-full object-contain"
                      />
                    </span>
                    <span className="text-[10.5px] leading-4 text-ink-muted">
                      {available ? labels.available : labels.unavailable}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {options && !anyAvailable ? (
            <p className="mt-3 text-xs leading-6 text-ink-muted">{labels.noProviders}</p>
          ) : null}
        </div>

        {error ? <Alert tone="danger" title={error} /> : null}

        <div className="flex flex-wrap items-center gap-3">
          <Button
            type="submit"
            size="sm"
            loading={pending}
            loadingLabel={labels.starting}
            disabled={!options || !selected?.available}
          >
            {t(labels.continueWith, { provider: selectedName })}
          </Button>
          <span className="text-[11px] leading-5 text-ink-muted">{labels.secureNote}</span>
        </div>
      </form>

      <div className="mt-6 rounded-lg border border-line bg-surface-muted/55 p-4 sm:p-5">
        <div className="flex items-start gap-3.5">
          <span
            aria-hidden="true"
            className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-line bg-surface text-brand-800 dark:text-brand-200"
          >
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <rect x="2.5" y="5" width="19" height="14" rx="2.5" />
              <path d="M2.5 9.5h19" />
              <path d="M6 14.5h4" opacity="0.55" />
              <circle cx="17.5" cy="14.5" r="1.2" className="fill-accent-500 stroke-none" />
            </svg>
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-display text-lg leading-tight tracking-[-0.015em] text-ink">
                {labels.cardTitle}
              </p>
              <span className="rounded-full border border-accent-500/35 bg-accent-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-accent-700 dark:border-accent-300/25 dark:bg-accent-700/15 dark:text-accent-100">
                {labels.cardBadge}
              </span>
            </div>
            <p className="mt-1.5 text-xs leading-6 text-ink-muted">{labels.cardBody}</p>

            <dl className="mt-3.5 grid gap-2 sm:grid-cols-2">
              <div className="rounded-md border border-line/80 bg-surface px-3 py-2.5">
                <dt className="text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-muted">
                  {labels.cardCurrenciesLabel}
                </dt>
                <dd className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  {["USD", "GBP", "CAD", "EUR", "AUD"].map((code) => (
                    <span
                      key={code}
                      className="rounded-sm border border-line bg-page px-1.5 py-0.5 font-mono text-[10.5px] font-semibold tracking-[0.02em] text-ink"
                    >
                      {code}
                    </span>
                  ))}
                  <span className="text-[10.5px] text-ink-muted">+</span>
                </dd>
                <dd className="sr-only">{labels.cardCurrenciesNote}</dd>
              </div>
              <div className="rounded-md border border-line/80 bg-surface px-3 py-2.5">
                <dt className="text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-muted">
                  {labels.cardWalletsLabel}
                </dt>
                <dd className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1.5 rounded-sm border border-line bg-page px-2 py-0.5 text-[10.5px] font-semibold text-ink">
                    <svg viewBox="0 0 24 24" className="size-3 text-ink" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <rect x="6.5" y="2.5" width="11" height="19" rx="2.5" />
                      <path d="M10.5 5.5h3" />
                      <circle cx="12" cy="17.5" r="0.9" fill="currentColor" stroke="none" />
                    </svg>
                    Apple Pay
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-sm border border-line bg-page px-2 py-0.5 text-[10.5px] font-semibold text-ink">
                    <svg viewBox="0 0 24 24" className="size-3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <rect x="2.5" y="5" width="19" height="14" rx="2.5" />
                      <path d="M2.5 9.5h19" />
                    </svg>
                    Google Pay
                  </span>
                </dd>
              </div>
            </dl>

            <p className="mt-3 text-[11px] leading-5 text-ink-muted">{labels.cardNote}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
