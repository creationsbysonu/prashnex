"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Alert, Button, Card, Input, Label } from "@prashnex/ui";
import { cn } from "@prashnex/ui";
import { LottiePlayer } from "@/components/motion/lottie-player";
import studyLoader from "@/components/motion/animations/study-loader.json";
import { ApiError, apiFetch } from "@/lib/client";
import { getDictionary, t, type Locale } from "@/i18n";
import type { ExamSummaryDto, MeDto } from "@/lib/types";
import { sortByExamOrder } from "@/lib/study-notes";

interface StartedAttempt {
  id: string;
}

export function OnboardingWizard({ initialLocale }: { initialLocale: Locale }) {
  const router = useRouter();
  const [locale, setLocale] = useState<Locale>(initialLocale);
  const dict = useMemo(() => getDictionary(locale), [locale]);

  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [exams, setExams] = useState<ExamSummaryDto[]>([]);

  const [displayName, setDisplayName] = useState("");
  const [examSlugs, setExamSlugs] = useState<string[]>([]);
  const [targetDate, setTargetDate] = useState("");
  const [confidence, setConfidence] = useState<number | null>(null);
  const [weeklyGoal, setWeeklyGoal] = useState(300);
  const [startDiagnostic, setStartDiagnostic] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [me, catalog] = await Promise.all([
          apiFetch<MeDto>("/users/me"),
          apiFetch<{ exams: ExamSummaryDto[] }>("/exams"),
        ]);
        if (!active) return;
        if (me.onboardingCompleted) {
          router.replace(`/${me.locale}/dashboard`);
          return;
        }
        setDisplayName(me.displayName);
        setLocale(me.locale);
        setWeeklyGoal(me.weeklyGoalMinutes || 300);
        setExamSlugs(me.exams.map((exam) => exam.slug));
        setExams(sortByExamOrder(catalog.exams));
        setLoading(false);
      } catch (caught) {
        if (caught instanceof ApiError && caught.status === 401) {
          router.replace(`/${initialLocale}/sign-in?returnTo=/${initialLocale}/onboarding`);
          return;
        }
        if (active) {
          setError(dict.common.error);
          setLoading(false);
        }
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  const totalSteps = 5;

  function toggleExam(slug: string) {
    setExamSlugs((current) =>
      current.includes(slug) ? current.filter((item) => item !== slug) : [...current, slug],
    );
  }

  async function finish() {
    if (examSlugs.length === 0) {
      setError(dict.onboarding.selectExam);
      setStep(1);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await apiFetch("/users/me/onboarding", {
        method: "POST",
        body: JSON.stringify({
          displayName: displayName.trim(),
          locale,
          examSlugs,
          targetExamDate: targetDate || null,
          confidence,
          weeklyGoalMinutes: weeklyGoal,
          startDiagnostic,
        }),
      });

      if (startDiagnostic) {
        try {
          const attempt = await apiFetch<StartedAttempt>("/attempts", {
            method: "POST",
            body: JSON.stringify({
              mode: "DIAGNOSTIC",
              examSlug: examSlugs[0],
              count: 10,
            }),
          });
          router.push(`/${locale}/practice/session/${attempt.id}`);
          return;
        } catch {
          router.push(`/${locale}/dashboard`);
          return;
        }
      }
      router.push(`/${locale}/dashboard`);
      router.refresh();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : dict.onboarding.error);
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center gap-3">
        <LottiePlayer animationData={studyLoader} className="size-20 dark:brightness-150" loop />
        <p className="text-center text-sm text-ink-muted" role="status">
          {dict.onboarding.loading}
        </p>
      </div>
    );
  }

  return (
    <Card className="w-full max-w-[36rem] p-7 sm:p-10">
      <p className="eyebrow">
        {t(dict.onboarding.step, { current: step + 1, total: totalSteps })}
      </p>
      <div className="mt-3 flex gap-1.5" aria-hidden="true">
        {Array.from({ length: totalSteps }).map((_, index) => (
          <span
            key={index}
            className={cn(
              "h-1 flex-1 rounded-full",
              index <= step ? "bg-brand-600" : "bg-brand-950/10 dark:bg-white/10",
            )}
          />
        ))}
      </div>

      {error ? (
        <div className="mt-4">
          <Alert tone="danger" title={error} />
        </div>
      ) : null}

      {step === 0 ? (
        <div className="mt-6">
          <h1 className="text-2xl leading-tight text-ink">{dict.onboarding.intro}</h1>
          <p className="mt-1 text-sm text-ink-muted">{dict.onboarding.introBody}</p>

          <div className="mt-5">
            <Label htmlFor="display-name">{dict.onboarding.nameLabel}</Label>
            <Input
              id="display-name"
              value={displayName}
              maxLength={80}
              onChange={(event) => setDisplayName(event.target.value)}
              autoComplete="name"
            />
          </div>

          <fieldset className="mt-5">
            <legend className="mb-1.5 text-sm font-medium text-ink">
              {dict.onboarding.languageTitle}
            </legend>
            <p className="mb-2 text-xs text-ink-muted">{dict.onboarding.languageBody}</p>
            <div className="flex gap-2">
              {(["en", "ne"] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setLocale(option)}
                  aria-pressed={locale === option}
                  className={cn(
                    "rounded-full border px-5 py-2.5 text-sm font-semibold transition-colors",
                    locale === option
                      ? "border-brand-600/50 bg-brand-700/10 text-brand-800 dark:text-brand-100"
                      : "border-line/70 text-ink-muted hover:bg-white/40 dark:hover:bg-white/5",
                  )}
                  lang={option}
                >
                  {option === "ne" ? "नेपाली" : "English"}
                </button>
              ))}
            </div>
          </fieldset>
        </div>
      ) : null}

      {step === 1 ? (
        <div className="mt-6">
          <h1 className="text-2xl leading-tight text-ink">{dict.onboarding.examsTitle}</h1>
          <p className="mt-1 text-sm text-ink-muted">{dict.onboarding.examsBody}</p>
          <div className="mt-5 grid gap-2 sm:grid-cols-2">
            {exams.map((exam) => {
              const selected = examSlugs.includes(exam.slug);
              return (
                <button
                  key={exam.slug}
                  type="button"
                  onClick={() => toggleExam(exam.slug)}
                  aria-pressed={selected}
                  className={cn(
                    "rounded-2xl border p-4 text-left transition-colors",
                    selected
                      ? "border-brand-600/50 bg-brand-700/10"
                      : "border-line/70 bg-white/25 hover:border-brand-400/50 hover:bg-white/50 dark:bg-white/5",
                  )}
                >
                  <span className="block text-sm font-semibold text-ink">
                    {locale === "ne" && exam.nameNe ? exam.nameNe : exam.name}
                  </span>
                  <span className="mt-0.5 block text-xs text-ink-muted">{exam.tagline}</span>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      {step === 2 ? (
        <div className="mt-6">
          <h1 className="text-2xl leading-tight text-ink">{dict.onboarding.targetTitle}</h1>
          <p className="mt-1 text-sm text-ink-muted">{dict.onboarding.targetBody}</p>
          <div className="mt-5">
            <Label htmlFor="target-date">{dict.onboarding.targetLabel}</Label>
            <Input
              id="target-date"
              type="date"
              value={targetDate}
              onChange={(event) => setTargetDate(event.target.value)}
            />
          </div>

          <fieldset className="mt-6">
            <legend className="text-sm font-medium text-ink">{dict.onboarding.confidenceTitle}</legend>
            <p className="mt-1 text-xs text-ink-muted">{dict.onboarding.confidenceBody}</p>
            <div className="mt-3 flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setConfidence(value)}
                  aria-pressed={confidence === value}
                  aria-label={`${value} / 5`}
                  className={cn(
                    "grid size-10 place-items-center rounded-full border text-sm font-semibold transition-colors",
                    confidence === value
                      ? "border-brand-700 bg-brand-700 text-white"
                      : "border-line/70 text-ink-muted hover:bg-white/40 dark:hover:bg-white/5",
                  )}
                >
                  {value}
                </button>
              ))}
            </div>
            <div className="mt-1.5 flex justify-between text-xs text-ink-muted">
              <span>{dict.onboarding.confidenceLow}</span>
              <span>{dict.onboarding.confidenceHigh}</span>
            </div>
          </fieldset>
        </div>
      ) : null}

      {step === 3 ? (
        <div className="mt-6">
          <h1 className="text-2xl leading-tight text-ink">{dict.onboarding.goalTitle}</h1>
          <p className="mt-1 text-sm text-ink-muted">{dict.onboarding.goalBody}</p>
          <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[120, 300, 600, 900].map((minutes) => (
              <button
                key={minutes}
                type="button"
                onClick={() => setWeeklyGoal(minutes)}
                aria-pressed={weeklyGoal === minutes}
                className={cn(                    "rounded-2xl border px-3 py-4 text-center transition-colors",
                    weeklyGoal === minutes
                      ? "border-brand-600/50 bg-brand-700/10 text-brand-900 dark:text-brand-100"
                      : "border-line/70 text-ink-muted hover:bg-white/40 dark:hover:bg-white/5",
                )}
              >
                <span className="block text-base font-semibold">{minutes}</span>
                <span className="text-xs">{dict.common.minutes}</span>
              </button>
            ))}
          </div>
          <div className="mt-4">
            <Label htmlFor="weekly-goal">{dict.onboarding.goalLabel}</Label>
            <Input
              id="weekly-goal"
              type="number"
              min={30}
              max={2400}
              value={weeklyGoal}
              onChange={(event) => setWeeklyGoal(Number(event.target.value))}
            />
          </div>
        </div>
      ) : null}

      {step === 4 ? (
        <div className="mt-6">
          <h1 className="text-2xl leading-tight text-ink">{dict.onboarding.diagnosticTitle}</h1>
          <p className="mt-1 text-sm text-ink-muted">{dict.onboarding.diagnosticBody}</p>
          <div className="mt-5 space-y-2">
            <button
              type="button"
              onClick={() => setStartDiagnostic(true)}
              aria-pressed={startDiagnostic}
              className={cn(
                "w-full rounded-2xl border px-4 py-3.5 text-left text-sm font-semibold transition-colors",
                startDiagnostic
                  ? "border-brand-600/50 bg-brand-700/10 text-brand-900 dark:text-brand-100"
                  : "border-line/70 text-ink-muted hover:bg-white/40 dark:hover:bg-white/5",
              )}
            >
              {dict.onboarding.diagnosticYes}
            </button>
            <button
              type="button"
              onClick={() => setStartDiagnostic(false)}
              aria-pressed={!startDiagnostic}
              className={cn(
                "w-full rounded-2xl border px-4 py-3.5 text-left text-sm font-semibold transition-colors",
                !startDiagnostic
                  ? "border-brand-600/50 bg-brand-700/10 text-brand-900 dark:text-brand-100"
                  : "border-line/70 text-ink-muted hover:bg-white/40 dark:hover:bg-white/5",
              )}
            >
              {dict.onboarding.diagnosticNo}
            </button>
          </div>
        </div>
      ) : null}

      <div className="mt-7 flex items-center justify-between gap-3">
        <Button
          variant="ghost"
          onClick={() => setStep((current) => Math.max(0, current - 1))}
          disabled={step === 0 || saving}
        >
          {dict.onboarding.back}
        </Button>
        <div className="flex items-center gap-2">
          {step > 0 && step < 4 ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setStep((current) => Math.min(4, current + 1))}
              disabled={saving}
            >
              {dict.onboarding.skip}
            </Button>
          ) : null}
          {step < 4 ? (
            <Button
              onClick={() => {
                if (step === 0 && displayName.trim().length < 2) return;
                setError(null);
                setStep((current) => Math.min(4, current + 1));
              }}
              disabled={step === 0 && displayName.trim().length < 2}
            >
              {dict.onboarding.next}
            </Button>
          ) : (
            <Button onClick={finish} disabled={saving}>
              {saving ? dict.onboarding.saving : dict.onboarding.finish}
            </Button>
          )}
        </div>
      </div>
    </Card>
  );
}
