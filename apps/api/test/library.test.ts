import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { NotFoundException } from "@nestjs/common";
import { LibraryService } from "../src/modules/library/library.service";
import type { PrismaService } from "../src/infra/prisma.service";
import type { SessionUser } from "../src/common/request-types";

const user = {
  id: "11111111-1111-4111-8111-111111111111",
  email: "learner@example.com",
  displayName: "Learner",
  locale: "en",
  roles: ["LEARNER"],
  sessionId: "session",
  onboardingCompleted: true,
} as SessionUser;

function question(id: string, stem: string) {
  return {
    id,
    publicId: `Q-${id}`,
    stem,
    difficulty: "MEDIUM",
    kind: "MCQ",
    topic: { id: `topic-${id}`, name: `Topic ${id}`, nameNe: null },
    translations: [{ locale: "en" as const, stem }],
  };
}

function createPrisma(overrides: Record<string, unknown> = {}) {
  const calls: Array<{ method: string; args: unknown }> = [];
  const prisma = {
    userPreference: {
      findUnique: async () => ({ locale: "en" }),
    },
    bookmark: {
      findMany: async () => [
        { question: question("q2", "Second"), createdAt: new Date("2026-01-03T00:00:00Z") },
        { question: question("q1", "First"), createdAt: new Date("2026-01-01T00:00:00Z") },
      ],
      upsert: async (args: unknown) => {
        calls.push({ method: "bookmark.upsert", args });
        return { createdAt: new Date("2026-01-05T00:00:00Z") };
      },
      deleteMany: async () => ({ count: 1 }),
    },
    personalNote: {
      findMany: async () => [
        {
          question: question("q1", "First"),
          body: "Watch the negation.",
          updatedAt: new Date("2026-01-04T00:00:00Z"),
        },
        {
          question: question("q3", "Third"),
          body: "Remember the formula.",
          updatedAt: new Date("2026-01-02T00:00:00Z"),
        },
      ],
      upsert: async (args: unknown) => {
        calls.push({ method: "personalNote.upsert", args });
        return {
          body: "Saved body",
          updatedAt: new Date("2026-01-06T00:00:00Z"),
        };
      },
      deleteMany: async () => ({ count: 1 }),
    },
    question: {
      findFirst: async () => ({ id: "q1" }),
    },
    ...overrides,
  };
  return { prisma: prisma as unknown as PrismaService, calls };
}

describe("LibraryService", () => {
  it("merges bookmarks and notes, newest activity first", async () => {
    const { prisma } = createPrisma();
    const service = new LibraryService(prisma);
    const result = await service.listSaved(user);

    assert.deepEqual(
      result.questions.map((entry) => entry.id),
      ["q1", "q2", "q3"],
    );
    assert.equal(result.bookmarkedCount, 2);
    assert.equal(result.noteCount, 2);

    const first = result.questions[0];
    assert.equal(first.bookmarkedAt, "2026-01-01T00:00:00.000Z");
    assert.equal(first.note?.body, "Watch the negation.");
    assert.equal(first.note?.updatedAt, "2026-01-04T00:00:00.000Z");

    const bookmarkOnly = result.questions.find((entry) => entry.id === "q2");
    assert.equal(bookmarkOnly?.note, null);
    const noteOnly = result.questions.find((entry) => entry.id === "q3");
    assert.equal(noteOnly?.bookmarkedAt, null);
    assert.equal(noteOnly?.note?.body, "Remember the formula.");
  });

  it("refuses to bookmark or annotate an unpublished question", async () => {
    const { prisma } = createPrisma({
      question: { findFirst: async () => null },
    });
    const service = new LibraryService(prisma);

    await assert.rejects(
      () => service.addBookmark(user, "missing"),
      (error: unknown) => error instanceof NotFoundException,
    );
    await assert.rejects(
      () => service.saveNote(user, "missing", "A note"),
      (error: unknown) => error instanceof NotFoundException,
    );
  });

  it("persists the validated note body for the signed-in learner", async () => {
    const { prisma, calls } = createPrisma();
    const service = new LibraryService(prisma);
    const result = await service.saveNote(user, "q1", "Watch the negation.");
    assert.equal(result.note.body, "Saved body");
    assert.equal(calls.length, 1);
    const upsert = calls[0].args as {
      where: { userId_questionId: { userId: string; questionId: string } };
      update: { body: string };
    };
    assert.equal(upsert.where.userId_questionId.userId, user.id);
    assert.equal(upsert.where.userId_questionId.questionId, "q1");
    assert.equal(upsert.update.body, "Watch the negation.");
  });
});
