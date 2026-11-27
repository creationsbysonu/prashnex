import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildRecommendations,
  createMasteryState,
  estimateReadiness,
  scheduleReview,
  summariseMastery,
  updateMastery,
  initialReviewState,
  type RecommendationContext,
} from "../src/index";

describe("mastery estimation", () => {
  it("prior mean is 50% with no evidence", () => {
    const summary = summariseMastery(createMasteryState());
    assert.equal(summary.mastery, 50);
    assert.equal(summary.confidence, 0);
    assert.equal(summary.sampleSize, 0);
  });

  it("moves upward with correct answers and reports confidence growth", () => {
    let state = createMasteryState();
    state = updateMastery(
      state,
      Array.from({ length: 20 }, () => ({ correct: true, difficulty: "MEDIUM" as const })),
    );
    const summary = summariseMastery(state);
    assert.ok(summary.mastery > 80);
    assert.ok(summary.confidence > 0.7);
    assert.equal(summary.label, "strong");
  });

  it("weights hard correct answers more than easy ones", () => {
    const easy = updateMastery(createMasteryState(), [
      { correct: true, difficulty: "EASY" },
      { correct: false, difficulty: "EASY" },
    ]);
    const hard = updateMastery(createMasteryState(), [
      { correct: true, difficulty: "HARD" },
      { correct: false, difficulty: "HARD" },
    ]);
    assert.ok(summariseMastery(hard).mastery > summariseMastery(easy).mastery);
  });
});

describe("readiness estimate", () => {
  const base = {
    consistencyDays: 15,
    windowDays: 28,
    targetConsistencyDays: 20,
  };

  it("is cautious with low evidence and exposes caveats", () => {
    const estimate = estimateReadiness({
      ...base,
      topics: [{ topicId: "t1", weight: 1, mastery: 90, confidence: 0.05, sampleSize: 2 }],
    });
    assert.equal(estimate.confidence, "low");
    assert.ok(estimate.score < 60);
    assert.ok(estimate.caveats.length >= 2);
    assert.match(estimate.methodology, /estimate/i);
  });

  it("increases with coverage and evidence", () => {
    const lowCoverage = estimateReadiness({
      ...base,
      topics: [
        { topicId: "t1", weight: 1, mastery: 80, confidence: 0.9, sampleSize: 40 },
        { topicId: "t2", weight: 1, mastery: 0, confidence: 0, sampleSize: 0 },
      ],
    });
    const fullCoverage = estimateReadiness({
      ...base,
      topics: [
        { topicId: "t1", weight: 1, mastery: 80, confidence: 0.9, sampleSize: 40 },
        { topicId: "t2", weight: 1, mastery: 80, confidence: 0.9, sampleSize: 40 },
      ],
    });
    assert.ok(fullCoverage.score > lowCoverage.score);
    assert.ok(lowCoverage.caveats.some((caveat) => /not been practised/.test(caveat)));
  });

  it("returns a foundation band for empty data", () => {
    const estimate = estimateReadiness({ ...base, topics: [], consistencyDays: 0 });
    assert.equal(estimate.score, 0);
    assert.equal(estimate.band, "foundation");
  });
});

describe("recommendations", () => {
  const context: RecommendationContext = {
    topics: [
      {
        topicId: "t1",
        topicName: "Nepal Geography",
        examSlug: "loksewa",
        attempts: 10,
        accuracy: 52,
        lastPracticedAt: "2026-11-10T10:00:00.000Z",
      },
    ],
    dueReviewCount: 0,
    unreviewedMistakeCount: 0,
    targetExamDate: null,
    weeklyGoalMinutes: 300,
    weeklyMinutes: 120,
    hasDiagnostic: true,
    now: "2026-11-13T00:00:00.000Z",
  };

  it("targets the weakest topic with an explicit reason", () => {
    const recommendations = buildRecommendations(context);
    const weak = recommendations.find((recommendation) => recommendation.code === "weak_topic");
    assert.ok(weak);
    assert.equal(weak.topicId, "t1");
    assert.equal(weak.params.accuracy, 52);
    assert.match(weak.description, /52%/);
  });

  it("prioritises diagnostic before other advice for new learners", () => {
    const recommendations = buildRecommendations({
      ...context,
      hasDiagnostic: false,
      topics: [],
    });
    assert.equal(recommendations[0]?.code, "diagnostic");
  });

  it("puts due reviews above topic practice", () => {
    const recommendations = buildRecommendations({ ...context, dueReviewCount: 12 });
    assert.equal(recommendations[0]?.code, "spaced_review");
  });

  it("never returns more than the limit and is deterministic", () => {
    const first = buildRecommendations({ ...context, dueReviewCount: 3, unreviewedMistakeCount: 8 });
    const second = buildRecommendations({ ...context, dueReviewCount: 3, unreviewedMistakeCount: 8 });
    assert.deepEqual(first, second);
    assert.ok(first.length <= 3);
  });
});

describe("spaced repetition", () => {
  const now = new Date("2026-11-13T00:00:00.000Z");

  it("schedules the first correct answer for tomorrow", () => {
    const state = initialReviewState(now, { correct: true });
    assert.equal(state.intervalDays, 1);
    assert.equal(state.repetitions, 1);
  });

  it("grows intervals on repeated correct answers", () => {
    let state = initialReviewState(now, { correct: true, confidence: 5 });
    state = scheduleReview(state, { correct: true, confidence: 5 }, now);
    const third = scheduleReview(state, { correct: true, confidence: 5 }, now);
    assert.ok(third.intervalDays >= 6);
    assert.ok(third.easeFactor >= 2.5);
  });

  it("resets after an incorrect answer", () => {
    let state = initialReviewState(now, { correct: true, confidence: 5 });
    state = scheduleReview(state, { correct: true, confidence: 5 }, now);
    const wrong = scheduleReview(state, { correct: false }, now);
    assert.equal(wrong.repetitions, 0);
    assert.equal(wrong.intervalDays, 1);
    assert.ok(wrong.easeFactor < 2.5);
  });
});
