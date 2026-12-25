import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  createQuestionSchema,
  onboardingSchema,
  openSelfScoreSchema,
  personalNoteSchema,
  startAttemptSchema,
} from "@prashnex/types";

const topicId = "9f8b4f7e-3c2a-4d1e-8b6a-1f2e3d4c5b6a";

describe("shared validation schemas", () => {
  it("requires exactly one correct option", () => {
    const base = {
      topicId,
      difficulty: "EASY" as const,
      stem: "What is the capital of Nepal?",
      explanation: "Kathmandu is the capital and largest city of Nepal.",
      options: [
        { text: "Kathmandu", isCorrect: true },
        { text: "Pokhara", isCorrect: true },
      ],
      copyrightStatus: "ORIGINAL" as const,
    };
    const parsed = createQuestionSchema.safeParse(base);
    assert.equal(parsed.success, false);

    const valid = createQuestionSchema.safeParse({
      ...base,
      options: [
        { text: "Kathmandu", isCorrect: true },
        { text: "Pokhara", isCorrect: false },
      ],
    });
    assert.equal(valid.success, true);
  });

  it("rejects duplicate options", () => {
    const parsed = createQuestionSchema.safeParse({
      topicId,
      difficulty: "EASY",
      stem: "Which option is correct?",
      explanation: "Only one option is correct by design of this test.",
      options: [
        { text: "Same", isCorrect: true },
        { text: "Same", isCorrect: false },
      ],
      copyrightStatus: "ORIGINAL",
    });
    assert.equal(parsed.success, false);
  });

  it("requires a template for mock attempts", () => {
    assert.equal(startAttemptSchema.safeParse({ mode: "MOCK", count: 10 }).success, false);
  });

  it("accepts full-length mock templates with more than 100 items", () => {
    const parsed = startAttemptSchema.safeParse({
      mode: "MOCK",
      templateSlug: "toefl-mock-1",
      count: 120,
    });
    assert.equal(parsed.success, true);
  });

  it("accepts a minimal onboarding payload and applies defaults", () => {
    const parsed = onboardingSchema.safeParse({
      displayName: "Sita",
      locale: "ne",
      examSlugs: ["loksewa"],
    });
    assert.equal(parsed.success, true);
    if (parsed.success) {
      assert.deepEqual(parsed.data.examSlugs, ["loksewa"]);
      assert.equal(parsed.data.startDiagnostic, false);
    }
  });

  it("rejects an invalid locale", () => {
    assert.equal(
      onboardingSchema.safeParse({ displayName: "Sita", locale: "fr" }).success,
      false,
    );
  });

  it("requires a non-empty personal note and trims it", () => {
    assert.equal(personalNoteSchema.safeParse({ body: "   " }).success, false);
    const parsed = personalNoteSchema.safeParse({ body: "  Watch the negation.  " });
    assert.equal(parsed.success, true);
    if (parsed.success) assert.equal(parsed.data.body, "Watch the negation.");
  });

  it("accepts only a whole ETS rubric score from 0 to 5", () => {
    assert.equal(openSelfScoreSchema.safeParse({ score: 0 }).success, true);
    assert.equal(openSelfScoreSchema.safeParse({ score: 5 }).success, true);
    assert.equal(openSelfScoreSchema.safeParse({ score: 6 }).success, false);
    assert.equal(openSelfScoreSchema.safeParse({ score: -1 }).success, false);
    assert.equal(openSelfScoreSchema.safeParse({ score: 3.5 }).success, false);
  });
});
