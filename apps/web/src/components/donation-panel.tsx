"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Alert, Button, Input, Label } from "@prashnex/ui";
import type { Dictionary, Locale } from "@/i18n";
import { t } from "@/i18n";
import { ApiError, apiFetch } from "@/lib/client";

type LocalProviderId = "esewa" | "khalti" | "connectips";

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

const LOCAL_PROVIDERS: Array<{ id: LocalProviderId; name: string; dot: string }> = [
  { id: "esewa", name: "eSewa", dot: "bg-[#60bb46]" },
  { id: "khalti", name: "Khalti", dot: "bg-[#5c2d91]" },
  { id: "connectips", name: "connectIPS", dot: "bg-[#00558f]" },
];

const FALLBACK_MIN = 10;
const FALLBACK_MAX = 50_000;
const FALLBACK_PRESETS = [50, 100, 250, 500, 1000];

function providerName(id: string | undefined): string {
  return LOCAL_PROVIDERS.find((provider) => provider.id === id)?.name ?? "online";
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
    try {
      const started = await apiFetch<DonationStartDto>("/donations", {
        method: "POST",
        body: JSON.stringify({ amountNpr: amount, provider, locale }),
      });
      if (started.kind === "redirect" && started.url) {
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
            <p className="mt-3 text-xs text-ink-muted">{labels.loadingOptions}</p>
          ) : (
            <div role="radiogroup" aria-label={labels.localTitle} className="mt-3 grid gap-2 sm:grid-cols-3">
              {LOCAL_PROVIDERS.map((item) => {
                const state = options.providers.find((entry) => entry.id === item.id);
                const available = state?.available ?? false;
                const active = provider === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    disabled={!available || pending}
                    onClick={() => setProvider(item.id)}
                    className={
                      active && available
                        ? "flex flex-col items-start gap-1 rounded-md border-2 border-brand-700 bg-brand-50 px-3 py-2.5 text-left dark:bg-brand-700/15"
                        : "flex flex-col items-start gap-1 rounded-md border border-line bg-surface px-3 py-2.5 text-left transition-colors hover:border-brand-700 disabled:cursor-not-allowed disabled:opacity-55 disabled:hover:border-line"
                    }
                  >
                    <span className="flex items-center gap-2 text-sm font-semibold text-ink">
                      <span aria-hidden="true" className={`size-2.5 rounded-full ${item.dot}`} />
                      {item.name}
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
            disabled={pending || !options || !selected?.available}
          >
            {pending ? labels.starting : t(labels.continueWith, { provider: selectedName })}
          </Button>
          <span className="text-[11px] leading-5 text-ink-muted">{labels.secureNote}</span>
        </div>
      </form>

      <div className="mt-6 rounded-lg border border-dashed border-line p-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="text-sm font-semibold text-ink">{labels.internationalTitle}</p>
            <p className="mt-1 text-xs leading-6 text-ink-muted">{labels.internationalBody}</p>
          </div>
          <span className="rounded-full border border-line px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
            {labels.internationalBadge}
          </span>
        </div>
      </div>
    </div>
  );
}
