import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../../infra/prisma.service";
import type { SessionUser } from "../../common/request-types";

interface SavedQuestionBase {
  id: string;
  publicId: string;
  stem: string;
  language: "en" | "ne";
  difficulty: string;
  kind: string;
  topic: { id: string; name: string; nameNe: string | null };
}

@Injectable()
export class LibraryService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Bookmarks and personal notes are private to the learner. Only published questions are
   * listed, so content that is unpublished or archived quietly leaves the library.
   */
  async listSaved(user: SessionUser) {
    const preference = await this.prisma.userPreference.findUnique({
      where: { userId: user.id },
      select: { locale: true },
    });
    const locale = preference?.locale ?? "en";

    const [bookmarks, notes] = await Promise.all([
      this.prisma.bookmark.findMany({
        where: { userId: user.id, question: { status: "PUBLISHED", deletedAt: null } },
        orderBy: { createdAt: "desc" },
        take: 200,
        include: {
          question: {
            select: {
              id: true,
              publicId: true,
              stem: true,
              difficulty: true,
              kind: true,
              topic: { select: { id: true, name: true, nameNe: true } },
              translations: { where: { locale: { in: [locale, "en"] } } },
            },
          },
        },
      }),
      this.prisma.personalNote.findMany({
        where: { userId: user.id, question: { status: "PUBLISHED", deletedAt: null } },
        orderBy: { updatedAt: "desc" },
        take: 200,
        include: {
          question: {
            select: {
              id: true,
              publicId: true,
              stem: true,
              difficulty: true,
              kind: true,
              topic: { select: { id: true, name: true, nameNe: true } },
              translations: { where: { locale: { in: [locale, "en"] } } },
            },
          },
        },
      }),
    ]);

    const saved = new Map<
      string,
      SavedQuestionBase & {
        bookmarkedAt: Date | null;
        note: { body: string; updatedAt: Date } | null;
      }
    >();

    for (const bookmark of bookmarks) {
      const question = this.base(bookmark.question, locale);
      saved.set(question.id, { ...question, bookmarkedAt: bookmark.createdAt, note: null });
    }

    for (const note of notes) {
      const question = this.base(note.question, locale);
      const existing = saved.get(question.id);
      saved.set(question.id, {
        ...question,
        bookmarkedAt: existing?.bookmarkedAt ?? null,
        note: { body: note.body, updatedAt: note.updatedAt },
      });
    }

    const questions = [...saved.values()]
      .sort((left, right) => {
        const leftAt = Math.max(
          left.bookmarkedAt?.getTime() ?? 0,
          left.note?.updatedAt.getTime() ?? 0,
        );
        const rightAt = Math.max(
          right.bookmarkedAt?.getTime() ?? 0,
          right.note?.updatedAt.getTime() ?? 0,
        );
        return rightAt - leftAt;
      })
      .map((entry) => ({
        id: entry.id,
        publicId: entry.publicId,
        stem: entry.stem,
        language: entry.language,
        difficulty: entry.difficulty,
        kind: entry.kind,
        topic: entry.topic,
        bookmarkedAt: entry.bookmarkedAt?.toISOString() ?? null,
        note: entry.note
          ? { body: entry.note.body, updatedAt: entry.note.updatedAt.toISOString() }
          : null,
      }));

    return {
      questions,
      bookmarkedCount: bookmarks.length,
      noteCount: notes.length,
    };
  }

  async addBookmark(user: SessionUser, questionId: string) {
    await this.assertPublished(questionId);
    const bookmark = await this.prisma.bookmark.upsert({
      where: { userId_questionId: { userId: user.id, questionId } },
      update: {},
      create: { userId: user.id, questionId },
    });
    return { bookmarked: true, bookmarkedAt: bookmark.createdAt.toISOString() };
  }

  async removeBookmark(user: SessionUser, questionId: string) {
    await this.prisma.bookmark.deleteMany({ where: { userId: user.id, questionId } });
    return { bookmarked: false };
  }

  async saveNote(user: SessionUser, questionId: string, body: string) {
    await this.assertPublished(questionId);
    const note = await this.prisma.personalNote.upsert({
      where: { userId_questionId: { userId: user.id, questionId } },
      update: { body },
      create: { userId: user.id, questionId, body },
    });
    return { note: { body: note.body, updatedAt: note.updatedAt.toISOString() } };
  }

  async removeNote(user: SessionUser, questionId: string) {
    await this.prisma.personalNote.deleteMany({ where: { userId: user.id, questionId } });
    return { note: null };
  }

  private async assertPublished(questionId: string) {
    const question = await this.prisma.question.findFirst({
      where: { id: questionId, status: "PUBLISHED", deletedAt: null },
      select: { id: true },
    });
    if (!question) throw new NotFoundException("Question not found.");
  }

  private base(
    question: {
      id: string;
      publicId: string;
      stem: string;
      difficulty: string;
      kind: string;
      topic: { id: string; name: string; nameNe: string | null };
      translations: Array<{ locale: "en" | "ne"; stem: string }>;
    },
    locale: "en" | "ne",
  ): SavedQuestionBase {
    const translation =
      question.translations.find((item) => item.locale === locale) ??
      question.translations.find((item) => item.locale === "en");
    return {
      id: question.id,
      publicId: question.publicId,
      stem: translation?.stem ?? question.stem,
      language: translation?.locale ?? "en",
      difficulty: question.difficulty,
      kind: question.kind,
      topic: question.topic,
    };
  }
}
