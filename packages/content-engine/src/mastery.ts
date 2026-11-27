import { clamp, round } from "./random";
import type { Difficulty } from "./scoring";

/** Beta-Binomial mastery tracker. Interpretable, auditable, cheap to update. */
export interface MasteryState {
  alpha: number;
  beta: number;
  correct: number;
  total: number;
}

export interface MasteryObservation {
  correct: boolean;
  difficulty: Difficulty;
}

const PRIOR_CORRECT = 2;
const PRIOR_WRONG = 2;

const WEIGHT: Record<Difficulty, { correct: number; wrong: number }> = {
  EASY: { correct: 0.75, wrong: 1.5 },
  MEDIUM: { correct: 1, wrong: 1 },
  HARD: { correct: 1.5, wrong: 0.75 },
};

export function createMasteryState(): MasteryState {
  return { alpha: PRIOR_CORRECT, beta: PRIOR_WRONG, correct: 0, total: 0 };
}

export function updateMastery(
  state: MasteryState,
  observations: readonly MasteryObservation[],
): MasteryState {
  let { alpha, beta, correct, total } = state;
  for (const observation of observations) {
    const weight = WEIGHT[observation.difficulty];
    total += 1;
    if (observation.correct) {
      correct += 1;
      alpha += weight.correct;
    } else {
      beta += weight.wrong;
    }
  }
  return { alpha, beta, correct, total };
}

export interface MasterySummary {
  /** 0–100 posterior mean. */
  mastery: number;
  /** 0–1, rises with sample size. */
  confidence: number;
  sampleSize: number;
  label: "needs_work" | "developing" | "proficient" | "strong";
}

export function summariseMastery(state: MasteryState): MasterySummary {
  const mean = state.alpha / (state.alpha + state.beta);
  const mastery = round(mean * 100, 1);
  const confidence = round(1 - Math.exp(-state.total / 12), 3);
  const label = mastery < 45 ? "needs_work" : mastery < 65 ? "developing" : mastery < 82 ? "proficient" : "strong";
  return { mastery, confidence, sampleSize: state.total, label };
}

export interface ReadinessTopic {
  topicId: string;
  /** Curriculum weight, e.g. share of exam marks. */
  weight: number;
  mastery: number;
  confidence: number;
  sampleSize: number;
}

export interface ReadinessInput {
  topics: readonly ReadinessTopic[];
  consistencyDays: number;
  windowDays: number;
  targetConsistencyDays: number;
}

export type ReadinessBand = "foundation" | "developing" | "on_track" | "strong";

export interface ReadinessEstimate {
  score: number;
  band: ReadinessBand;
  confidence: "low" | "medium" | "high";
  sampleSize: number;
  coverage: number;
  caveats: string[];
  methodology: string;
}

/**
 * Estimated preparation level. Deliberately cautious: shrinks low-evidence topics toward
 * the mean, penalises uncovered syllabus, and never describes the score as a prediction.
 */
export function estimateReadiness(input: ReadinessInput): ReadinessEstimate {
  const totalWeight = input.topics.reduce((sum, topic) => sum + Math.max(0, topic.weight), 0);
  const coveredTopics = input.topics.filter((topic) => topic.sampleSize > 0);
  const coverage = input.topics.length === 0 ? 0 : coveredTopics.length / input.topics.length;

  let weighted = 0;
  let weightSum = 0;
  for (const topic of input.topics) {
    const weight = Math.max(0, topic.weight);
    if (weight === 0) continue;
    const evidence = clamp(topic.confidence, 0, 1);
    const shrunk = topic.mastery * evidence + 50 * (1 - evidence);
    weighted += weight * shrunk;
    weightSum += weight;
  }

  const base = weightSum === 0 ? 0 : weighted / weightSum;
  const consistencyRatio =
    input.targetConsistencyDays === 0
      ? 0
      : clamp(input.consistencyDays / input.targetConsistencyDays, 0, 1);
  const coverageFactor = 0.6 + 0.4 * coverage;
  const consistencyFactor = 0.85 + 0.15 * consistencyRatio;
  const score = round(clamp(base * coverageFactor * consistencyFactor, 0, 100), 1);

  const sampleSize = input.topics.reduce((sum, topic) => sum + topic.sampleSize, 0);
  const confidence = sampleSize < 30 ? "low" : sampleSize < 100 ? "medium" : "high";
  const band: ReadinessBand =
    score < 35 ? "foundation" : score < 55 ? "developing" : score < 75 ? "on_track" : "strong";

  const caveats: string[] = [
    "This is a study estimate based on your practice, not a prediction of your exam result.",
  ];
  if (coverage < 0.6) caveats.push("Several syllabus topics have not been practised yet.");
  if (confidence === "low") caveats.push("More practice is needed before this estimate is stable.");
  if (consistencyRatio < 0.5) {
    caveats.push("Study consistency is currently affecting this estimate.");
  }
  if (totalWeight === 0) caveats.push("No syllabus weighting is configured for this exam yet.");

  return {
    score,
    band,
    confidence,
    sampleSize,
    coverage: round(coverage, 3),
    caveats,
    methodology:
      "This estimate combines weighted topic mastery (Beta-Binomial), syllabus coverage, and recent study consistency. Low-evidence topics are pulled toward the midpoint to avoid overconfidence.",
  };
}
