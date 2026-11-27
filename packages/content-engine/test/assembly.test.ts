import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { assembleQuestions, type PoolQuestion } from "../src/assembly";

const pool: PoolQuestion[] = [
  { id: "a1", topicId: "t1", difficulty: "EASY", seenAt: 1_000 },
  { id: "a2", topicId: "t1", difficulty: "EASY", seenAt: null },
  { id: "a3", topicId: "t1", difficulty: "MEDIUM", seenAt: 500 },
  { id: "b1", topicId: "t2", difficulty: "MEDIUM", seenAt: null },
  { id: "b2", topicId: "t2", difficulty: "HARD", seenAt: 900 },
  { id: "b3", topicId: "t2", difficulty: "HARD", seenAt: 2_000 },
];

describe("assembleQuestions", () => {
  it("returns the requested number without duplicates", () => {
    const result = assembleQuestions(pool, { count: 4, seed: 7 });
    assert.equal(result.questions.length, 4);
    assert.equal(new Set(result.questions.map((question) => question.id)).size, 4);
    assert.equal(result.shortfall, 0);
  });

  it("is deterministic for the same seed", () => {
    const first = assembleQuestions(pool, { count: 4, seed: 42 });
    const second = assembleQuestions(pool, { count: 4, seed: 42 });
    assert.deepEqual(
      first.questions.map((question) => question.id),
      second.questions.map((question) => question.id),
    );
  });

  it("prioritises unseen questions", () => {
    const result = assembleQuestions(pool, { count: 2, seed: 3, preferUnseen: true });
    assert.deepEqual(
      result.questions.map((question) => question.id).sort(),
      ["a2", "b1"],
    );
  });

  it("honours topic quotas where possible", () => {
    const result = assembleQuestions(pool, {
      count: 3,
      seed: 5,
      blueprint: { topicQuotas: { t2: 2 } },
    });
    assert.equal(result.questions.filter((question) => question.topicId === "t2").length, 2);
  });

  it("honours exclusion and restriction lists", () => {
    const result = assembleQuestions(pool, {
      count: 5,
      seed: 1,
      excludeIds: ["a1"],
      onlyIds: ["a1", "a3", "b2"],
    });
    assert.deepEqual(
      result.questions.map((question) => question.id).sort(),
      ["a3", "b2"],
    );
    assert.equal(result.shortfall, 3);
  });

  it("respects the difficulty range", () => {
    const result = assembleQuestions(pool, {
      count: 10,
      seed: 1,
      difficultyRange: { min: "EASY", max: "MEDIUM" },
    });
    assert.equal(result.questions.length, 4);
    assert.ok(result.questions.every((question) => question.difficulty !== "HARD"));
  });

  it("reports a shortfall rather than inventing questions", () => {
    const result = assembleQuestions(pool, { count: 20, seed: 1 });
    assert.equal(result.questions.length, 6);
    assert.equal(result.shortfall, 14);
  });

  it("applies difficulty weights when filling remaining slots", () => {
    const large: PoolQuestion[] = Array.from({ length: 90 }, (_, index) => ({
      id: `q${index}`,
      topicId: `t${index % 3}`,
      difficulty: index < 30 ? "EASY" : index < 60 ? "MEDIUM" : "HARD",
      seenAt: index,
    }));
    const result = assembleQuestions(large, {
      count: 30,
      seed: 9,
      preferUnseen: false,
      blueprint: { difficultyWeights: { EASY: 1, MEDIUM: 1, HARD: 1 } },
    });
    const counts = result.questions.reduce<Record<string, number>>((acc, question) => {
      acc[question.difficulty] = (acc[question.difficulty] ?? 0) + 1;
      return acc;
    }, {});
    assert.equal(counts.EASY, 10);
    assert.equal(counts.MEDIUM, 10);
    assert.equal(counts.HARD, 10);
  });

  it("rejects invalid counts", () => {
    assert.throws(() => assembleQuestions(pool, { count: 0 }));
  });
});
