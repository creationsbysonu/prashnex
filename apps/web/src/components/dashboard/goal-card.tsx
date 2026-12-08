"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Badge, Button, Card, Input, Progress } from "@prashnex/ui";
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

  const percentage = Math.min(
    100,
    Math.round((completedMinutes * 100) / Math.max(target, 1)),
  );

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
    <Card className="p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold text-ink">{title}</h2>
        <Badge tone="accent">{percentage}%</Badge>
      </div>

      <p className="mt-3 font-display text-3xl tabular-nums text-ink">
        {formatNumber(completedMinutes, locale)}
        <span className="text-sm font-medium text-ink-muted">
          {" "}
          / {formatNumber(target, locale)} {minutesLabel}
        </span>
      </p>
      <Progress value={percentage} label={title} className="mt-3" />

      {editing ? (
        <form
          className="mt-4 space-y-2"
          onSubmit={(event) => {
            event.preventDefault();
            void save();
          }}
        >
          <label htmlFor="weekly-goal" className="sr-only">
            {title}
          </label>
          <Input
            id="weekly-goal"
            type="number"
            min={30}
            max={2400}
            step={30}
            value={value}
            autoFocus
            onChange={(event) => setValue(Number(event.target.value))}
          />
          <p className="text-xs text-ink-muted">{rangeLabel}</p>
          <div className="flex gap-2">
            <Button type="submit" size="sm" disabled={saving}>
              {saving ? "…" : saveLabel}
            </Button>
            <Button type="button" size="sm" variant="ghost" onClick={cancel} disabled={saving}>
              {cancelLabel}
            </Button>
          </div>
        </form>
      ) : (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-ink-muted">{saved ? savedLabel : hint}</p>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => {
              setEditing(true);
              setSaved(false);
            }}
          >
            {editLabel}
          </Button>
        </div>
      )}

      {error ? (
        <p role="alert" className="mt-2 text-xs text-danger-700 dark:text-danger-500">
          {error}
        </p>
      ) : null}
    </Card>
  );
}
