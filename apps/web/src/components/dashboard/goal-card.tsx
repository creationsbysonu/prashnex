"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ApiError, apiFetch } from "@/lib/client";
import { formatNumber, type Locale } from "@/i18n";

interface GoalCardProps {
  locale: Locale;
  title: string;
  hint: string;
  minutesLabel: string;
  editLabel: string;
  saveLabel: string;
  cancelLabel: string;
  savedLabel: string;
  rangeLabel: string;
  completedMinutes: number;
  targetMinutes: number;
}

export function GoalCard({
  locale,
  title,
  hint,
  minutesLabel,
  editLabel,
  saveLabel,
  cancelLabel,
  savedLabel,
  rangeLabel,
  completedMinutes,
  targetMinutes,
}: GoalCardProps) {
  const router = useRouter();
  const [target, setTarget] = useState(targetMinutes);
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(targetMinutes);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const percentage = Math.min(100, Math.round((completedMinutes * 100) / Math.max(target, 1)));

  function cancel() {
    setValue(target);
    setEditing(false);
    setError(null);
  }

  async function save() {
    const next = Math.max(30, Math.min(2400, Math.round(value || target)));
    setSaving(true);
    setError(null);
    try {
      await apiFetch("/users/me/goal", {
        method: "PATCH",
        body: JSON.stringify({ weeklyGoalMinutes: next }),
      });
      setTarget(next);
      setEditing(false);
      setSaved(true);
      router.refresh();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not save your goal.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="border border-[#cfcfc8] bg-white">
      <div className="flex items-center justify-between gap-3 border-b border-[#e7e7e1] bg-[#fafaf7] px-4 py-2.5">
        <h2 className="text-[10px] font-semibold uppercase tracking-[0.15em] text-[#6b7280]">
          {title}
        </h2>
        <span className="border border-[var(--exam-accent)]/40 bg-[#eef4fb] px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-[var(--exam-accent)]">
          {percentage}%
        </span>
      </div>

      <div className="px-4 py-3.5">
        <p className="text-[26px] font-bold leading-none tabular-nums text-[#111827]">
          {formatNumber(completedMinutes, locale)}
          <span className="text-[12px] font-medium text-[#6b7280]">
            {" "}
            / {formatNumber(target, locale)} {minutesLabel}
          </span>
        </p>
        <div className="mt-3 h-1.5 w-full bg-[#ecece6]" aria-hidden="true">
          <div
            className="h-full bg-[var(--exam-accent)]"
            style={{ width: `${percentage}%` }}
          />
        </div>

        {editing ? (
          <form
            className="mt-3.5 space-y-2"
            onSubmit={(event) => {
              event.preventDefault();
              void save();
            }}
          >
            <label htmlFor="weekly-goal" className="sr-only">
              {title}
            </label>
            <input
              id="weekly-goal"
              type="number"
              min={30}
              max={2400}
              step={30}
              value={value}
              autoFocus
              onChange={(event) => setValue(Number(event.target.value))}
              className="h-9 w-full border border-[#c9c9c2] bg-white px-3 text-[13px] text-[#111827] outline-none focus:border-[var(--exam-accent)] focus:ring-1 focus:ring-[var(--exam-accent)]"
            />
            <p className="text-[11px] text-[#6b7280]">{rangeLabel}</p>
            <div className="flex gap-2">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex h-8 items-center border border-[var(--exam-accent)] bg-[var(--exam-accent)] px-3 text-[11.5px] font-semibold text-white hover:bg-[var(--exam-accent-dark)] disabled:opacity-50"
              >
                {saving ? "…" : saveLabel}
              </button>
              <button
                type="button"
                onClick={cancel}
                disabled={saving}
                className="inline-flex h-8 items-center border border-transparent px-3 text-[11.5px] font-semibold text-[var(--exam-accent)] hover:bg-[#eef4fb] disabled:opacity-50"
              >
                {cancelLabel}
              </button>
            </div>
          </form>
        ) : (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] text-[#6b7280]">{saved ? savedLabel : hint}</p>
            <button
              type="button"
              onClick={() => {
                setEditing(true);
                setSaved(false);
              }}
              className="text-[11.5px] font-semibold text-[var(--exam-accent)] hover:text-[var(--exam-accent-dark)]"
            >
              {editLabel}
            </button>
          </div>
        )}

        {error ? (
          <p role="alert" className="mt-2 text-[11.5px] text-[#b3261e]">
            {error}
          </p>
        ) : null}
      </div>
    </section>
  );
}
