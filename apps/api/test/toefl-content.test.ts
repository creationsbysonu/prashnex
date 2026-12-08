import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { TOEFL_QUESTIONS, TOEFL_SETS, TOEFL_SUBJECTS } from "../prisma/toefl-content";

/**
 * The seed runs outside the API's typecheck project and its data is only exercised at seed
 * time, so these checks guard the ETS-aligned TOEFL sets against drift: every set must be a
 * complete, distinct ten-item form and every item must point at a real syllabus topic.
 */
describe("TOEFL seeded sets", () => {
  const topicKeys = new Set(
    TOEFL_SUBJECTS.flatMap((subject) =>
      subject.sections.flatMap((section) => section.topics.map((topic) => `toefl:${topic.slug}`)),
    ),
  );
  const byPublicId = new Map(TOEFL_QUESTIONS.map((question) => [question.publicId, question]));

  it("ships ten distinct sets of ten items", () => {
    assert.equal(TOEFL_SETS.length, 10);
    const seen = new Set<string>();
    for (const set of TOEFL_SETS) {
      const ids = [...set.reading, ...set.listening, ...set.writing];
      assert.equal(ids.length, 10, `${set.slug} should have 10 items`);
      assert.equal(new Set(ids).size, 10, `${set.slug} repeats an item`);
      for (const id of ids) {
        assert.ok(byPublicId.has(id), `${set.slug} references unknown item ${id}`);
        seen.add(id);
      }
    }
    assert.equal(seen.size, 100, "every authored item should belong to exactly one set");
  });

  it("keeps every item internally consistent", () => {
    const publicIds = new Set<string>();
    for (const question of TOEFL_QUESTIONS) {
      assert.ok(!publicIds.has(question.publicId), `duplicate ${question.publicId}`);
      publicIds.add(question.publicId);
      assert.ok(topicKeys.has(question.topicKey), `${question.publicId} has unknown topic`);
      assert.ok(question.options.length >= 3, `${question.publicId} has too few options`);
      assert.equal(
        new Set(question.options).size,
        question.options.length,
        `${question.publicId} repeats an option`,
      );
      assert.ok(
        question.correctIndex >= 0 && question.correctIndex < question.options.length,
        `${question.publicId} has an out-of-range answer`,
      );
      assert.ok(
        question.explanation.trim().length > 0,
        `${question.publicId} lacks an explanation`,
      );
    }
  });

  it("covers all MCQ-assessable ETS task types", () => {
    for (const taskType of [
      "toefl:complete-the-words",
      "toefl:read-in-daily-life",
      "toefl:academic-passage",
      "toefl:choose-a-response",
      "toefl:listen-to-a-conversation",
      "toefl:listen-to-an-announcement",
      "toefl:listen-to-an-academic-talk",
      "toefl:build-a-sentence",
    ]) {
      assert.ok(
        TOEFL_QUESTIONS.some((question) => question.topicKey === taskType),
        `no items for ${taskType}`,
      );
    }
  });
});
