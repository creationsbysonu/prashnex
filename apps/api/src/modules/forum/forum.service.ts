import {
  BadRequestException,
  ForbiddenException,
  HttpException,
  HttpStatus,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { randomUUID } from "node:crypto";
import { nepalDayRange } from "../../common/day";
import type { SessionUser } from "../../common/request-types";
import { PrismaService } from "../../infra/prisma.service";
import { SupabaseStorageService } from "../../infra/supabase-storage.service";

/** Keeps forum images light. The browser compresses before upload; the server enforces this cap. */
export const FORUM_IMAGE_MAX_BYTES = 512 * 1024;
export const FORUM_PAGE_SIZE = 20;
export const FORUM_DAILY_QUESTION_LIMIT = 3;
const MAX_REPLIES_PER_PAGE = 100;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

export interface UploadedForumImage {
  buffer: Buffer;
  mimetype: string;
  originalname: string;
  size: number;
}

const examSelect = { slug: true, name: true, nameNe: true } as const;
const authorSelect = { profile: { select: { displayName: true } } } as const;
const replySelect = {
  id: true,
  authorId: true,
  body: true,
  imageKey: true,
  createdAt: true,
  author: { select: authorSelect },
  reactions: { select: { userId: true, value: true } },
} as const;

interface AuthorRow {
  profile: { displayName: string } | null;
}

interface ReactionRow {
  userId: string;
  value: string;
}

function summarizeReactions(rows: ReactionRow[], viewerId?: string) {
  let likeCount = 0;
  let dislikeCount = 0;
  let viewerReaction: "LIKE" | "DISLIKE" | null = null;
  for (const row of rows) {
    if (row.value === "LIKE") likeCount += 1;
    else if (row.value === "DISLIKE") dislikeCount += 1;
    if (viewerId && row.userId === viewerId) {
      viewerReaction = row.value === "LIKE" ? "LIKE" : "DISLIKE";
    }
  }
  return { likeCount, dislikeCount, viewerReaction };
}

/** Detect the real image type from bytes so a renamed file cannot bypass the allowlist. */
export function detectForumImage(buffer: Buffer): { ext: "webp" | "png" | "jpg"; mime: string } | null {
  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return { ext: "webp", mime: "image/webp" };
  }
  if (buffer.length >= 8 && buffer.subarray(0, 8).equals(PNG_SIGNATURE)) {
    return { ext: "png", mime: "image/png" };
  }
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { ext: "jpg", mime: "image/jpeg" };
  }
  return null;
}

@Injectable()
export class ForumService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: SupabaseStorageService,
  ) {}

  async listExams(actor: SessionUser) {
    const { start, end } = nepalDayRange();
    const [exams, postedToday] = await Promise.all([
      this.prisma.exam.findMany({
        where: { isActive: true },
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
        select: {
          slug: true,
          name: true,
          nameNe: true,
          _count: { select: { forumThreads: true } },
        },
      }),
      this.prisma.forumThread.count({
        where: { authorId: actor.id, createdAt: { gte: start, lt: end } },
      }),
    ]);
    return {
      exams: exams.map((exam) => ({
        slug: exam.slug,
        name: exam.name,
        nameNe: exam.nameNe,
        threadCount: exam._count.forumThreads,
      })),
      dailyLimit: FORUM_DAILY_QUESTION_LIMIT,
      remainingToday: Math.max(0, FORUM_DAILY_QUESTION_LIMIT - postedToday),
    };
  }

  async listMyThreads(actor: SessionUser) {
    const threads = await this.prisma.forumThread.findMany({
      where: { authorId: actor.id },
      orderBy: { createdAt: "desc" },
      take: 100,
      select: {
        id: true,
        title: true,
        body: true,
        imageKey: true,
        isSolved: true,
        lastActivityAt: true,
        createdAt: true,
        exam: { select: examSelect },
        _count: { select: { replies: true } },
      },
    });
    return {
      threads: threads.map((thread) => ({
        id: thread.id,
        exam: thread.exam,
        title: thread.title,
        excerpt: makeExcerpt(thread.body),
        hasImage: Boolean(thread.imageKey),
        isSolved: thread.isSolved,
        replyCount: thread._count.replies,
        lastActivityAt: thread.lastActivityAt,
        createdAt: thread.createdAt,
      })),
    };
  }

  async listThreads(examSlug: string, page: number) {
    const exam = await this.prisma.exam.findFirst({
      where: { slug: examSlug, isActive: true },
      select: { id: true, ...examSelect },
    });
    if (!exam) throw new NotFoundException("Exam not found.");

    const safePage = Math.max(1, Math.min(500, page));
    const [total, threads] = await Promise.all([
      this.prisma.forumThread.count({ where: { examId: exam.id } }),
      this.prisma.forumThread.findMany({
        where: { examId: exam.id },
        orderBy: [{ lastActivityAt: "desc" }, { createdAt: "desc" }],
        skip: (safePage - 1) * FORUM_PAGE_SIZE,
        take: FORUM_PAGE_SIZE,
        select: {
          id: true,
          title: true,
          body: true,
          imageKey: true,
          isSolved: true,
          lastActivityAt: true,
          createdAt: true,
          author: { select: authorSelect },
          _count: { select: { replies: true } },
        },
      }),
    ]);

    return {
      exam: { slug: exam.slug, name: exam.name, nameNe: exam.nameNe },
      threads: threads.map((thread) => ({
        id: thread.id,
        title: thread.title,
        excerpt: makeExcerpt(thread.body),
        hasImage: Boolean(thread.imageKey),
        isSolved: thread.isSolved,
        replyCount: thread._count.replies,
        lastActivityAt: thread.lastActivityAt,
        createdAt: thread.createdAt,
        author: this.toAuthor(thread.author),
      })),
      page: safePage,
      pageSize: FORUM_PAGE_SIZE,
      total,
      hasMore: safePage * FORUM_PAGE_SIZE < total,
    };
  }

  async getThread(id: string, viewer?: SessionUser) {
    if (!UUID_PATTERN.test(id)) throw new NotFoundException("Discussion not found.");
    const thread = await this.prisma.forumThread.findUnique({
      where: { id },
      select: {
        id: true,
        examId: true,
        authorId: true,
        title: true,
        body: true,
        imageKey: true,
        isSolved: true,
        lastActivityAt: true,
        createdAt: true,
        exam: { select: examSelect },
        author: { select: authorSelect },
      },
    });
    if (!thread) throw new NotFoundException("Discussion not found.");

    const [replies, replyCount] = await Promise.all([
      this.prisma.forumReply.findMany({
        where: { threadId: id },
        orderBy: { createdAt: "asc" },
        take: MAX_REPLIES_PER_PAGE,
        select: replySelect,
      }),
      this.prisma.forumReply.count({ where: { threadId: id } }),
    ]);

    return {
      id: thread.id,
      exam: thread.exam,
      title: thread.title,
      body: thread.body,
      imageUrl: this.imageUrl(thread.imageKey),
      isSolved: thread.isSolved,
      lastActivityAt: thread.lastActivityAt,
      createdAt: thread.createdAt,
      author: this.toAuthor(thread.author),
      isOwner: viewer?.id === thread.authorId,
      replyCount,
      replies: replies.map((reply) => this.toReply(reply, viewer?.id)),
    };
  }

  async createThread(
    actor: SessionUser,
    input: { examSlug: string; title: string; body: string },
    file: UploadedForumImage | undefined,
  ) {
    const exam = await this.prisma.exam.findFirst({
      where: { slug: input.examSlug, isActive: true },
      select: { id: true },
    });
    if (!exam) throw new NotFoundException("Exam not found.");

    const { start, end } = nepalDayRange();
    const postedToday = await this.prisma.forumThread.count({
      where: { authorId: actor.id, createdAt: { gte: start, lt: end } },
    });
    if (postedToday >= FORUM_DAILY_QUESTION_LIMIT) {
      throw new HttpException(
        `You can post up to ${FORUM_DAILY_QUESTION_LIMIT} questions per day. Please come back tomorrow.`,
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const image = await this.storeImage(file);
    try {
      const thread = await this.prisma.forumThread.create({
        data: {
          examId: exam.id,
          authorId: actor.id,
          title: input.title,
          body: input.body,
          ...(image ?? {}),
        },
        select: { id: true },
      });
      return this.getThread(thread.id, actor);
    } catch (error) {
      if (image) await this.removeImage(image.imageKey);
      throw error;
    }
  }

  async createReply(
    actor: SessionUser,
    threadId: string,
    input: { body: string },
    file: UploadedForumImage | undefined,
  ) {
    if (!UUID_PATTERN.test(threadId)) throw new NotFoundException("Discussion not found.");
    const thread = await this.prisma.forumThread.findUnique({
      where: { id: threadId },
      select: { id: true, authorId: true, title: true },
    });
    if (!thread) throw new NotFoundException("Discussion not found.");

    const image = await this.storeImage(file);
    const now = new Date();
    try {
      const reply = await this.prisma.$transaction(async (tx) => {
        const created = await tx.forumReply.create({
          data: {
            threadId,
            authorId: actor.id,
            body: input.body,
            ...(image ?? {}),
          },
          select: replySelect,
        });
        await tx.forumThread.update({
          where: { id: threadId },
          data: { lastActivityAt: now },
        });
        if (thread.authorId !== actor.id) {
          await tx.notification.create({
            data: {
              userId: thread.authorId,
              type: "forum_reply",
              title: `New reply on: ${thread.title}`,
              body: `${actor.displayName?.trim() || "A learner"} replied to your question.`,
              href: `/forum/${threadId}`,
            },
          });
        }
        return created;
      });
      return { reply: this.toReply(reply, actor.id), lastActivityAt: now };
    } catch (error) {
      if (image) await this.removeImage(image.imageKey);
      throw error;
    }
  }

  async setReplyReaction(
    actor: SessionUser,
    replyId: string,
    reaction: "LIKE" | "DISLIKE" | null,
  ) {
    if (!UUID_PATTERN.test(replyId)) throw new NotFoundException("Reply not found.");
    const reply = await this.prisma.forumReply.findUnique({
      where: { id: replyId },
      select: { id: true },
    });
    if (!reply) throw new NotFoundException("Reply not found.");

    if (reaction === null) {
      await this.prisma.forumReplyReaction.deleteMany({
        where: { replyId, userId: actor.id },
      });
    } else {
      await this.prisma.forumReplyReaction.upsert({
        where: { replyId_userId: { replyId, userId: actor.id } },
        create: { replyId, userId: actor.id, value: reaction },
        update: { value: reaction },
      });
    }

    const reactions = await this.prisma.forumReplyReaction.findMany({
      where: { replyId },
      select: { userId: true, value: true },
    });
    return { replyId, ...summarizeReactions(reactions, actor.id) };
  }

  async deleteThread(actor: SessionUser, id: string) {
    if (!UUID_PATTERN.test(id)) throw new NotFoundException("Discussion not found.");
    const thread = await this.prisma.forumThread.findUnique({
      where: { id },
      select: {
        id: true,
        authorId: true,
        imageKey: true,
        replies: { select: { imageKey: true } },
      },
    });
    if (!thread) throw new NotFoundException("Discussion not found.");
    if (thread.authorId !== actor.id) {
      throw new ForbiddenException("You can delete only your own question.");
    }

    await this.prisma.$transaction([
      this.prisma.forumThread.delete({ where: { id } }),
      this.prisma.notification.deleteMany({
        where: { type: "forum_reply", href: `/forum/${id}` },
      }),
    ]);
    const keys = [thread.imageKey, ...thread.replies.map((reply) => reply.imageKey)].filter(
      (key): key is string => Boolean(key),
    );
    await Promise.all(keys.map((key) => this.removeImage(key)));
    return { deleted: true };
  }

  async setSolved(actor: SessionUser, id: string, solved: boolean) {
    if (!UUID_PATTERN.test(id)) throw new NotFoundException("Discussion not found.");
    const thread = await this.prisma.forumThread.findUnique({
      where: { id },
      select: { authorId: true },
    });
    if (!thread) throw new NotFoundException("Discussion not found.");
    if (thread.authorId !== actor.id) {
      throw new ForbiddenException("Only the author can change the solved mark.");
    }
    const updated = await this.prisma.forumThread.update({
      where: { id },
      data: { isSolved: solved },
      select: { id: true, isSolved: true },
    });
    return updated;
  }

  async deleteReply(actor: SessionUser, id: string) {
    if (!UUID_PATTERN.test(id)) throw new NotFoundException("Reply not found.");
    const reply = await this.prisma.forumReply.findUnique({
      where: { id },
      select: {
        id: true,
        threadId: true,
        authorId: true,
        imageKey: true,
        thread: { select: { createdAt: true } },
      },
    });
    if (!reply) throw new NotFoundException("Reply not found.");
    if (reply.authorId !== actor.id) {
      throw new ForbiddenException("You can delete only your own reply.");
    }

    await this.prisma.forumReply.delete({ where: { id } });
    const latest = await this.prisma.forumReply.findFirst({
      where: { threadId: reply.threadId },
      orderBy: { createdAt: "desc" },
      select: { createdAt: true },
    });
    await this.prisma.forumThread.update({
      where: { id: reply.threadId },
      data: { lastActivityAt: latest?.createdAt ?? reply.thread.createdAt },
    });
    if (reply.imageKey) await this.removeImage(reply.imageKey);
    return { deleted: true };
  }

  private async storeImage(file: UploadedForumImage | undefined) {
    if (!file) return null;
    if (
      file.size <= 0 ||
      file.buffer.length <= 0 ||
      file.size > FORUM_IMAGE_MAX_BYTES ||
      file.buffer.length > FORUM_IMAGE_MAX_BYTES
    ) {
      throw new BadRequestException("Image must be 500 KB or smaller after shrinking.");
    }
    const detected = detectForumImage(file.buffer);
    if (!detected) {
      throw new BadRequestException("Use a JPG, PNG or WebP image.");
    }
    const imageKey = `forum/${randomUUID()}.${detected.ext}`;
    await this.storage.uploadPublicObject({
      key: imageKey,
      body: file.buffer,
      contentType: detected.mime,
    });
    return {
      imageKey,
      imageMime: detected.mime,
      imageSize: file.size,
    };
  }

  private async removeImage(key: string) {
    try {
      await this.storage.removePublicObject(key);
    } catch {
      // The database row is already gone; a stale object must not fail the request.
    }
  }

  private imageUrl(key: string | null): string | null {
    return key ? this.storage.publicObjectUrl(key) : null;
  }

  private toAuthor(author: AuthorRow | null) {
    return { displayName: author?.profile?.displayName?.trim() || "Learner" };
  }

  private toReply(
    reply: {
      id: string;
      authorId: string;
      body: string;
      imageKey: string | null;
      createdAt: Date;
      author: AuthorRow | null;
      reactions: ReactionRow[];
    },
    viewerId?: string,
  ) {
    return {
      id: reply.id,
      body: reply.body,
      imageUrl: this.imageUrl(reply.imageKey),
      createdAt: reply.createdAt,
      author: this.toAuthor(reply.author),
      isOwner: viewerId === reply.authorId,
      ...summarizeReactions(reply.reactions, viewerId),
    };
  }
}

function makeExcerpt(body: string): string {
  const clean = body.replace(/\s+/g, " ").trim();
  return clean.length > 180 ? `${clean.slice(0, 177).trimEnd()}…` : clean;
}
