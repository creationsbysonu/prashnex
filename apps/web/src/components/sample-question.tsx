"use client";

import { useState } from "react";
import { Badge, Button } from "@prashnex/ui";
import { cn } from "@prashnex/ui";
import type { Dictionary, Locale } from "@/i18n";

const options = [
  { id: "koshi", label: "Koshi Province" },
  { id: "bagmati", label: "Bagmati Province" },
  { id: "karnali", label: "Karnali Province" },
  { id: "sudur", label: "Sudurpashchim Province" },
];

export function SampleQuestion({ dict, locale }: { dict: Dictionary; locale: Locale }) {
  const [selected, setSelected] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(false);

  return (
    <div className="relative">
      <div
        className="absolute -inset-5 -z-10 rounded-[2.5rem] bg-gradient-to-br from-brand-200/50 via-accent-200/35 to-transparent blur-2xl"
        aria-hidden="true"
      />
      <div className="glass-panel-strong rounded-[2rem] p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Badge tone="brand">{dict.landing.sampleLabel}</Badge>
          <span className="text-[11px] font-medium tracking-wide text-ink-muted">
            Loksewa · General Knowledge
          </span>
        </div>

        <div className="mt-6 flex items-center gap-2" aria-hidden="true">
          <span className="h-px w-8 bg-brand-700/25" />
          <span className="size-1 rounded-full bg-accent-500" />
          <span className="text-[10px] uppercase tracking-[0.18em] text-ink-muted">MCQ</span>
        </div>

        <p
          className="mt-3 text-[17px] font-medium leading-8 text-ink"
          lang={locale === "ne" ? "ne" : "en"}
        >
          {dict.landing.sampleQuestion}
        </p>

        <div role="radiogroup" aria-label={dict.landing.sampleLabel} className="mt-5 space-y-2">
          {options.map((option, index) => {
            const isSelected = selected === option.id;
            const isCorrect = option.id === "koshi";
            const showState = revealed;
            return (
              <button
                key={option.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => {
                  setSelected(option.id);
                  setRevealed(true);
                }}
                className={cn(
                  "flex w-full items-center gap-3 rounded-2xl border px-4 py-3.5 text-left text-sm transition-all duration-200",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600",
                  !showState &&
                    "border-white/55 bg-white/30 hover:border-brand-500/40 hover:bg-white/55 dark:border-white/10 dark:bg-white/5 dark:hover:bg-white/10",
                  showState &&
                    isCorrect &&
                    "border-success-700/30 bg-success-50/80 text-success-700 dark:bg-success-700/15 dark:text-success-50",
                  showState &&
                    isSelected &&
                    !isCorrect &&
                    "border-danger-700/30 bg-danger-50/80 text-danger-700 dark:bg-danger-700/15 dark:text-danger-50",
                  showState &&
                    !isSelected &&
                    !isCorrect &&
                    "border-white/45 bg-white/15 text-ink-muted dark:border-white/10 dark:bg-white/5",
                )}
              >
                <span
                  className={cn(
                    "grid size-6 shrink-0 place-items-center rounded-full border text-[11px] font-semibold",
                    showState && isCorrect
                      ? "border-success-700 bg-success-700 text-white"
                      : "border-line/80 bg-white/45 text-ink-muted dark:bg-white/5",
                  )}
                  aria-hidden="true"
                >
                  {String.fromCharCode(65 + index)}
                </span>
                <span className="flex-1">{option.label}</span>
                {showState && isCorrect ? (
                  <span className="text-[10px] font-semibold uppercase tracking-[0.14em]">
                    ✓
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>

        <div aria-live="polite" className="mt-4 min-h-10 text-sm">
          {revealed && selected ? (
            <p
              className={cn(
                "rounded-xl px-3 py-2",
                selected === "koshi"
                  ? "bg-success-50/60 text-success-700"
                  : "bg-danger-50/60 text-danger-700",
              )}
            >
              {selected === "koshi" ? dict.landing.sampleCorrect : dict.landing.sampleIncorrect}
            </p>
          ) : (
            <p className="text-xs leading-5 text-ink-muted">{dict.landing.sampleHint}</p>
          )}
        </div>

        {!revealed ? (
          <Button
            variant="ghost"
            size="sm"
            className="mt-1 px-0 hover:bg-transparent"
            onClick={() => setRevealed(true)}
          >
            {dict.landing.sampleToggle}
          </Button>
        ) : null}
      </div>
    </div>
  );
}
