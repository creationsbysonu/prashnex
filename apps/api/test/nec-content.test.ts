import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  NEC_MOCKS,
  NEC_QUESTIONS,
  NEC_SUBJECTS,
} from "../prisma/nec-content";

/**
 * The NEC seed is outside the API typecheck project, so these checks guard the Computer
 * Engineering licence bank against drift: every syllabus topic has items, every item is
 * internally consistent, and every mock is a full 100-question NEC paper.
 */
describe("NEC Licence seeded content", () => {
  const topics = NEC_SUBJECTS.flatMap((subject) =>
    subject.sections.flatMap((section) =>
      section.topics.map((topic) => `nec-license:${topic.slug}`),
    ),
  );
  const topicKeys = new Set(topics);
  const byPublicId = new Map(NEC_QUESTIONS.map((question) => [question.publicId, question]));

  it("matches the NEC 10-chapter, 60-sub-section syllabus", () => {
    const sections = NEC_SUBJECTS.flatMap((subject) => subject.sections);
    assert.equal(sections.length, 10);
    assert.equal(topics.length, 60);
    assert.equal(topicKeys.size, 60, "topic slugs must be unique within the exam");
    for (const section of sections) {
      assert.equal(section.topics.length, 6, `${section.slug} should have six sub-sections`);
    }
  });

  it("ships two questions for every sub-section", () => {
    assert.equal(NEC_QUESTIONS.length, 120);
    for (const topic of topics) {
      const count = NEC_QUESTIONS.filter((question) => question.topicKey === topic).length;
      assert.equal(count, 2, `${topic} should have exactly two items`);
    }
  });

  it("keeps every item internally consistent", () => {
    const publicIds = new Set<string>();
    for (const question of NEC_QUESTIONS) {
      assert.ok(!publicIds.has(question.publicId), `duplicate ${question.publicId}`);
      publicIds.add(question.publicId);
      assert.ok(topicKeys.has(question.topicKey), `${question.publicId} has unknown topic`);
      assert.equal(question.options?.length, 4, `${question.publicId} should have four options`);
      assert.equal(
        new Set(question.options).size,
        question.options?.length,
        `${question.publicId} repeats an option`,
      );
      assert.ok(
        question.correctIndex !== undefined &&
          question.correctIndex >= 0 &&
          question.correctIndex < (question.options?.length ?? 0),
        `${question.publicId} has an out-of-range answer`,
      );
      assert.ok(
        question.explanation.trim().length > 0,
        `${question.publicId} lacks an explanation`,
      );
    }
  });

  it("ships ten full 100-question mocks following the NEC pattern", () => {
    assert.equal(NEC_MOCKS.length, 10);
    const forms = new Set<string>();
    for (const mock of NEC_MOCKS) {
      assert.equal(mock.slug, `nec-mock-${NEC_MOCKS.indexOf(mock) + 1}`);
      assert.equal(mock.durationMinutes, 120);
      const ids = mock.sections.flatMap((section) => section.questionPublicIds);
      assert.equal(ids.length, 100, `${mock.slug} should have 100 items`);
      assert.equal(new Set(ids).size, 100, `${mock.slug} repeats an item`);
      for (const id of ids) {
        assert.ok(byPublicId.has(id), `${mock.slug} references unknown item ${id}`);
      }
      for (let chapter = 1; chapter <= 10; chapter += 1) {
        const prefix = `nec-license:ch${chapter}-`;
        const count = ids.filter((id) => byPublicId.get(id)?.topicKey.startsWith(prefix)).length;
        assert.equal(count, 10, `${mock.slug} should have 10 items from chapter ${chapter}`);
      }
      forms.add([...ids].sort().join(","));
    }
    assert.equal(forms.size, 10, "every mock should be a distinct form");
  });
});
