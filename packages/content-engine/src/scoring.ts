import { clamp, round } from "./random";

export type Difficulty = "EASY" | "MEDIUM" | "HARD";

export interface ScoredQuestion {
  questionId: string;
  topicId: string;
  topicName?: string;
  difficulty: Difficulty;
  correctOptionId: string;
  selectedOptionId: string | null;
  markedForReview: boolean;
  sectionId?: string | null;
}

export interface SectionScoringRule {
  marksPerQuestion?: number;
  negativeMarksPerWrong?: number;
}

export interface ScoringRules {
  /** Marks awarded for a correct answer. */
  marksPerQuestion: number;
  /** Absolute marks deducted for a wrong answer (0 disables negative marking). */
  negativeMarksPerWrong: number;
  /** When false (default), the total score is floored at zero. */
  allowNegativeTotal?: boolean;
  /** Per-section overrides, keyed by section id. */
  sectionRules?: Record<string, SectionScoringRule>;
  /** Optional pass mark as a percentage of max score. */
  passingPercentage?: number;
}

export interface TopicScore {
  topicId: string;
  topicName: string | null;
  total: number;
  correct: number;
  incorrect: number;
  skipped: number;
  accuracy: number;
  score: number;
  maxScore: number;
}

export interface ScoreResult {
  totalQuestions: number;
  correct: number;
  incorrect: number;
  skipped: number;
  markedForReview: number;
  rawScore: number;
  maxScore: number;
  percentage: number;
  accuracy: number;
  passed: boolean | null;
  topics: TopicScore[];
}

function resolveRules(rules: ScoringRules, sectionId: string | null | undefined) {
  const override = sectionId ? rules.sectionRules?.[sectionId] : undefined;
  return {
    marksPerQuestion: override?.marksPerQuestion ?? rules.marksPerQuestion,
    negativeMarksPerWrong: override?.negativeMarksPerWrong ?? rules.negativeMarksPerWrong,
  };
}

/**
 * Scores an attempt using only server-persisted question state. Never trust client scores.
 * Unanswered questions score zero (no negative marking); accuracy ignores skipped questions.
 */
export function scoreAttempt(questions: readonly ScoredQuestion[], rules: ScoringRules): ScoreResult {
  if (!Number.isFinite(rules.marksPerQuestion) || rules.marksPerQuestion <= 0) {
    throw new Error("marksPerQuestion must be a positive number");
  }
  if (!Number.isFinite(rules.negativeMarksPerWrong) || rules.negativeMarksPerWrong < 0) {
    throw new Error("negativeMarksPerWrong must be zero or positive");
  }

  let correct = 0;
  let incorrect = 0;
  let skipped = 0;
  let markedForReview = 0;
  let rawScore = 0;
  let maxScore = 0;

  const topics = new Map<string, TopicScore>();

  for (const question of questions) {
    const applied = resolveRules(rules, question.sectionId);
    const questionMax = applied.marksPerQuestion;
    maxScore += questionMax;

    if (question.markedForReview) markedForReview += 1;

    let bucket = topics.get(question.topicId);
    if (!bucket) {
      bucket = {
        topicId: question.topicId,
        topicName: question.topicName ?? null,
        total: 0,
        correct: 0,
        incorrect: 0,
        skipped: 0,
        accuracy: 0,
        score: 0,
        maxScore: 0,
      };
      topics.set(question.topicId, bucket);
    }
    bucket.total += 1;
    bucket.maxScore += questionMax;

    if (question.selectedOptionId === null) {
      skipped += 1;
      bucket.skipped += 1;
      continue;
    }

    if (question.selectedOptionId === question.correctOptionId) {
      correct += 1;
      bucket.correct += 1;
      rawScore += questionMax;
      bucket.score += questionMax;
    } else {
      incorrect += 1;
      bucket.incorrect += 1;
      rawScore -= applied.negativeMarksPerWrong;
      bucket.score -= applied.negativeMarksPerWrong;
    }
  }

  if (rules.allowNegativeTotal !== true) {
    rawScore = Math.max(0, rawScore);
    for (const bucket of topics.values()) {
      bucket.score = Math.max(0, bucket.score);
    }
  }

  const attempted = correct + incorrect;
  for (const bucket of topics.values()) {
    const bucketAttempted = bucket.correct + bucket.incorrect;
    bucket.accuracy = bucketAttempted === 0 ? 0 : round((bucket.correct / bucketAttempted) * 100);
    bucket.score = round(bucket.score);
    bucket.maxScore = round(bucket.maxScore);
  }

  const percentage = maxScore === 0 ? 0 : round((correct / questions.length) * 100);
  const passed =
    rules.passingPercentage === undefined ? null : percentage >= rules.passingPercentage;

  return {
    totalQuestions: questions.length,
    correct,
    incorrect,
    skipped,
    markedForReview,
    rawScore: round(rawScore),
    maxScore: round(maxScore),
    percentage,
    accuracy: attempted === 0 ? 0 : round((correct / attempted) * 100),
    passed,
    topics: [...topics.values()].sort((a, b) => a.topicId.localeCompare(b.topicId)),
  };
}

/**
 * Percentile threshold policy: never show a percentile without a statistically defensible cohort.
 */
export function percentileIsDefensible(cohortSize: number, minimumCohort = 200): boolean {
  return cohortSize >= minimumCohort;
}

/**
 * Given a learner's score and the cohort's scores (lower is better), compute percentile.
 * Returns null when the cohort is too small.
 */
export function computePercentile(
  score: number,
  cohortScores: readonly number[],
  minimumCohort = 200,
): number | null {
  if (!percentileIsDefensible(cohortScores.length, minimumCohort)) return null;
  const atOrBelow = cohortScores.filter((value) => value <= score).length;
  return clamp(round((atOrBelow / cohortScores.length) * 100, 1), 0, 100);
}
