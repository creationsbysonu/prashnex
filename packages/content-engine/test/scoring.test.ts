import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { computePercentile, scoreAttempt, type ScoredQuestion } from "../src/scoring";

const q = (
  id: string,
  topicId: string,
  correctOptionId: string,
  selectedOptionId: string | null,
  extra: Partial<ScoredQuestion> = {},
): ScoredQuestion => ({
  questionId: id,
  topicId,
  difficulty: "MEDIUM",
  correctOptionId,
  selectedOptionId,
  markedForReview: false,
  ...extra,
});

describe("scoreAttempt", () => {
  it("computes counts, accuracy and percentage with no negative marking", () => {
    const result = scoreAttempt(
      [
        q("1", "t1", "a", "a"),
        q("2", "t1", "b", "b"),
        q("3", "t1", "c", "c"),
        q("4", "t2", "a", "b"),
        q("5", "t2", "a", null),
      ],
      { marksPerQuestion: 1, negativeMarksPerWrong: 0 },
    );

    assert.equal(result.correct, 3);
    assert.equal(result.incorrect, 1);
    assert.equal(result.skipped, 1);
    assert.equal(result.rawScore, 3);
    assert.equal(result.maxScore, 5);
    assert.equal(result.percentage, 60);
    assert.equal(result.accuracy, 75);
    assert.equal(result.passed, null);
    assert.equal(result.topics.length, 2);
  });

  it("applies negative marking per wrong answer and floors at zero by default", () => {
    const result = scoreAttempt(
      [q("1", "t1", "a", "b"), q("2", "t1", "a", "c")],
      { marksPerQuestion: 2, negativeMarksPerWrong: 0.5 },
    );
    assert.equal(result.rawScore, 0);
    assert.equal(result.maxScore, 4);
    assert.equal(result.percentage, 0);
    assert.equal(result.topics[0]?.score, 0);
  });

  it("allows a negative total when explicitly configured", () => {
    const result = scoreAttempt(
      [q("1", "t1", "a", "b"), q("2", "t1", "a", "c")],
      { marksPerQuestion: 2, negativeMarksPerWrong: 0.5, allowNegativeTotal: true },
    );
    assert.equal(result.rawScore, -1);
    assert.equal(result.topics[0]?.score, -1);
  });

  it("honours per-section rules", () => {
    const result = scoreAttempt(
      [
        q("1", "t1", "a", "a", { sectionId: "s1" }),
        q("2", "t1", "a", "b", { sectionId: "s1" }),
        q("3", "t1", "a", "a", { sectionId: "s2" }),
      ],
      {
        marksPerQuestion: 1,
        negativeMarksPerWrong: 0,
        sectionRules: { s1: { marksPerQuestion: 2, negativeMarksPerWrong: 1 } },
      },
    );
    // s1: +2 − 1 = 1; s2: +1 → raw 2 of max 5
    assert.equal(result.rawScore, 2);
    assert.equal(result.maxScore, 5);
  });

  it("does not count skipped questions as incorrect accuracy", () => {
    const result = scoreAttempt([q("1", "t1", "a", null)], {
      marksPerQuestion: 1,
      negativeMarksPerWrong: 0,
    });
    assert.equal(result.accuracy, 0);
    assert.equal(result.skipped, 1);
  });

  it("reports pass/fail when a passing percentage is configured", () => {
    const result = scoreAttempt([q("1", "t1", "a", "a"), q("2", "t1", "a", "b")], {
      marksPerQuestion: 1,
      negativeMarksPerWrong: 0,
      passingPercentage: 40,
    });
    assert.equal(result.passed, true);
  });

  it("rejects invalid scoring rules", () => {
    assert.throws(() =>
      scoreAttempt([], { marksPerQuestion: 0, negativeMarksPerWrong: 0 }),
    );
    assert.throws(() =>
      scoreAttempt([], { marksPerQuestion: 1, negativeMarksPerWrong: -1 }),
    );
  });

  it("handles an empty attempt", () => {
    const result = scoreAttempt([], { marksPerQuestion: 1, negativeMarksPerWrong: 0.25 });
    assert.equal(result.totalQuestions, 0);
    assert.equal(result.percentage, 0);
    assert.equal(result.topics.length, 0);
  });
});

describe("percentile policy", () => {
  it("returns null below the minimum cohort size", () => {
    assert.equal(computePercentile(80, [50, 60, 70], 200), null);
  });

  it("computes percentile for a defensible cohort", () => {
    const cohort = Array.from({ length: 200 }, (_, index) => index * 0.5);
    const percentile = computePercentile(50, cohort);
    assert.ok(percentile !== null && percentile > 45 && percentile < 55);
  });
});
