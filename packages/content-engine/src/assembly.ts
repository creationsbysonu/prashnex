import { createRandom, shuffle } from "./random";
import type { Difficulty } from "./scoring";

export interface PoolQuestion {
  id: string;
  topicId: string;
  difficulty: Difficulty;
  /** Epoch ms when the learner last saw/answered this question, null if never. */
  seenAt?: number | null;
}

export interface AssemblyBlueprint {
  /** Exact number of questions to draw from specific topics (soft quotas). */
  topicQuotas?: Record<string, number>;
  /** Relative difficulty weights, e.g. { EASY: 3, MEDIUM: 5, HARD: 2 }. */
  difficultyWeights?: Partial<Record<Difficulty, number>>;
}

export interface AssemblyRequest {
  count: number;
  blueprint?: AssemblyBlueprint;
  difficultyRange?: { min: Difficulty; max: Difficulty } | null;
  excludeIds?: readonly string[];
  /** Restrict the pool (e.g. previous mistakes only). */
  onlyIds?: readonly string[];
  /** When true, unseen questions are preferred, then least-recently-seen. */
  preferUnseen?: boolean;
  seed?: number;
}

export interface AssemblyResult {
  questions: PoolQuestion[];
  shortfall: number;
}

const DIFFICULTY_RANK: Record<Difficulty, number> = { EASY: 0, MEDIUM: 1, HARD: 2 };
const ALL_DIFFICULTIES: Difficulty[] = ["EASY", "MEDIUM", "HARD"];

function inRange(question: PoolQuestion, range: AssemblyRequest["difficultyRange"]): boolean {
  if (!range) return true;
  const rank = DIFFICULTY_RANK[question.difficulty];
  return rank >= DIFFICULTY_RANK[range.min] && rank <= DIFFICULTY_RANK[range.max];
}

function orderCandidates(
  candidates: readonly PoolQuestion[],
  random: () => number,
  preferUnseen: boolean,
): PoolQuestion[] {
  const shuffled = shuffle(candidates, random);
  if (!preferUnseen) return shuffled;
  return shuffled.sort((a, b) => {
    const aSeen = a.seenAt ?? null;
    const bSeen = b.seenAt ?? null;
    if (aSeen === null && bSeen !== null) return -1;
    if (aSeen !== null && bSeen === null) return 1;
    if (aSeen !== null && bSeen !== null) return aSeen - bSeen;
    return 0;
  });
}

/**
 * Deterministically assembles an attempt from a question pool.
 * Guarantees: no duplicate questions, exclusions honoured, quotas attempted before global fill,
 * coverage-aware fallback when quotas cannot be met.
 */
export function assembleQuestions(
  pool: readonly PoolQuestion[],
  request: AssemblyRequest,
): AssemblyResult {
  if (!Number.isInteger(request.count) || request.count < 1) {
    throw new Error("count must be a positive integer");
  }

  const random = createRandom(request.seed ?? 1);
  const excluded = new Set(request.excludeIds ?? []);
  const only = request.onlyIds ? new Set(request.onlyIds) : null;

  const eligible = new Map<string, PoolQuestion>();
  for (const question of pool) {
    if (excluded.has(question.id)) continue;
    if (only && !only.has(question.id)) continue;
    if (!inRange(question, request.difficultyRange)) continue;
    if (!eligible.has(question.id)) eligible.set(question.id, question);
  }

  const chosen: PoolQuestion[] = [];
  const chosenIds = new Set<string>();

  const take = (question: PoolQuestion) => {
    if (chosen.length >= request.count) return false;
    if (chosenIds.has(question.id)) return false;
    chosen.push(question);
    chosenIds.add(question.id);
    return true;
  };

  const quotas = request.blueprint?.topicQuotas ?? {};
  const byTopic = new Map<string, PoolQuestion[]>();
  for (const question of eligible.values()) {
    const list = byTopic.get(question.topicId) ?? [];
    list.push(question);
    byTopic.set(question.topicId, list);
  }

  for (const [topicId, quota] of Object.entries(quotas)) {
    if (quota <= 0) continue;
    const candidates = orderCandidates(
      byTopic.get(topicId) ?? [],
      random,
      request.preferUnseen ?? true,
    );
    let taken = 0;
    for (const candidate of candidates) {
      if (taken >= quota || chosen.length >= request.count) break;
      if (take(candidate)) taken += 1;
    }
  }

  if (chosen.length < request.count) {
    const remaining = [...eligible.values()].filter((question) => !chosenIds.has(question.id));
    const ordered = orderCandidates(remaining, random, request.preferUnseen ?? true);

    const weights = request.blueprint?.difficultyWeights;
    if (weights && Object.values(weights).some((weight) => (weight ?? 0) > 0)) {
      const slots = request.count - chosen.length;
      const totalWeight = ALL_DIFFICULTIES.reduce((sum, d) => sum + (weights[d] ?? 0), 0);
      const desired = ALL_DIFFICULTIES.map((difficulty) => ({
        difficulty,
        take: Math.floor((slots * (weights[difficulty] ?? 0)) / totalWeight),
      }));
      let assigned = desired.reduce((sum, entry) => sum + entry.take, 0);
      let index = 0;
      while (assigned < slots) {
        const entry = desired[index % desired.length];
        if (entry) {
          entry.take += 1;
          assigned += 1;
        }
        index += 1;
      }

      for (const { difficulty, take: amount } of desired) {
        let taken = 0;
        for (const question of ordered) {
          if (taken >= amount || chosen.length >= request.count) break;
          if (question.difficulty !== difficulty || chosenIds.has(question.id)) continue;
          if (take(question)) taken += 1;
        }
      }
    }

    for (const question of ordered) {
      if (chosen.length >= request.count) break;
      take(question);
    }
  }

  return {
    questions: chosen,
    shortfall: Math.max(0, request.count - chosen.length),
  };
}
