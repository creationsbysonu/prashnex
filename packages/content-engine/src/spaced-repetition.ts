/** SM-2 inspired scheduling with confidence-aware quality mapping. */

export interface ReviewState {
  intervalDays: number;
  easeFactor: number;
  repetitions: number;
  dueAt: string;
}

export interface ReviewOutcome {
  correct: boolean;
  /** Optional self-reported confidence 1–5 from the practice screen. */
  confidence?: number | null;
}

const DAY_MS = 86_400_000;
const MIN_EASE = 1.3;

function quality(outcome: ReviewOutcome): number {
  if (!outcome.correct) {
    return outcome.confidence && outcome.confidence >= 4 ? 2 : 1;
  }
  if (outcome.confidence && outcome.confidence <= 2) return 3;
  if (outcome.confidence === 3) return 4;
  return 5;
}

function addDays(now: Date, days: number): string {
  return new Date(now.getTime() + days * DAY_MS).toISOString();
}

export function initialReviewState(now: Date, outcome: ReviewOutcome): ReviewState {
  return scheduleReview(
    { intervalDays: 0, easeFactor: 2.5, repetitions: 0, dueAt: now.toISOString() },
    outcome,
    now,
  );
}

export function scheduleReview(
  previous: ReviewState,
  outcome: ReviewOutcome,
  now: Date,
): ReviewState {
  const q = quality(outcome);
  let easeFactor = previous.easeFactor;
  let repetitions = previous.repetitions;
  let intervalDays: number;

  if (q < 3) {
    repetitions = 0;
    intervalDays = 1;
    // A wrong answer lowers ease; confidently wrong answers lower it further.
    const penalty = outcome.confidence && outcome.confidence >= 4 ? 0.5 : 0.3;
    easeFactor = Math.max(MIN_EASE, easeFactor - penalty);
  } else {
    repetitions += 1;
    easeFactor = Math.max(
      MIN_EASE,
      easeFactor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)),
    );
    if (repetitions === 1) intervalDays = 1;
    else if (repetitions === 2) intervalDays = 3;
    else intervalDays = Math.max(1, Math.round(previous.intervalDays * easeFactor));
  }

  intervalDays = Math.min(intervalDays, 180);

  return {
    intervalDays,
    easeFactor: Math.round(easeFactor * 100) / 100,
    repetitions,
    dueAt: addDays(now, intervalDays),
  };
}

export function isDue(state: Pick<ReviewState, "dueAt">, now: Date): boolean {
  return Date.parse(state.dueAt) <= now.getTime();
}
