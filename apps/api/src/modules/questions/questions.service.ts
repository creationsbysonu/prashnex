import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from "@nestjs/common";
import { createHash, randomUUID } from "node:crypto";
import { can, type CreateQuestionInput, type QuestionTransitionInput, type Permission, type ReportQuestionInput } from "@prashnex/types";
import type { QuestionStatus, ReviewDecision } from "@prisma/client";
import { PrismaService } from "../../infra/prisma.service";
import { AuditService } from "../../common/audit.service";
import { maskEmail } from "../../common/privacy";
import type { RequestWithContext, SessionUser } from "../../common/request-types";
import {
  SupabaseStorageService,
  questionAssetKey,
} from "../../infra/supabase-storage.service";
import { ASSET_MAX_BYTES, ASSET_MAX_PER_QUESTION, assetExtensionFor } from "./question-assets";

const TRANSITIONS: Record<string, Partial<Record<QuestionTransitionInput["action"], QuestionStatus>>> = {
  DRAFT: { submit_review: "IN_REVIEW" },
  REJECTED: { submit_review: "IN_REVIEW" },
  IN_REVIEW: { approve: "APPROVED", reject: "REJECTED", request_revision: "DRAFT" },
  APPROVED: { publish: "PUBLISHED", request_revision: "DRAFT" },
  PUBLISHED: { unpublish: "APPROVED", deprecate: "DEPRECATED" },
  DEPRECATED: { archive: "ARCHIVED" },
  ARCHIVED: {},
};

const ACTION_PERMISSION: Record<QuestionTransitionInput["action"], Permission | null> = {
  submit_review: null,
  approve: "question:review",
  reject: "question:review",
  request_revision: "question:review",
  publish: "question:publish",
  unpublish: "question:publish",
  deprecate: "question:retire",
  archive: "question:retire",
};

@Injectable()
export class QuestionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly storage: SupabaseStorageService,
  ) {}

  async create(user: SessionUser, input: CreateQuestionInput, request: RequestWithContext) {
    const topic = await this.prisma.topic.findFirst({
      where: { id: input.topicId, isActive: true },
      select: { id: true },
    });
    if (!topic) throw new BadRequestException("Topic not found.");

    const publicId = `PX-${randomUUID().replace(/-/g, "").slice(0, 10).toUpperCase()}`;

    const question = await this.prisma.$transaction(async (tx) => {
      const source = input.source
        ? await tx.questionSource.create({
            data: {
              title: input.source.title,
              url: input.source.url,
              publisher: input.source.publisher,
              year: input.source.year,
            },
          })
        : null;

      const created = await tx.question.create({
        data: {
          publicId,
          topicId: input.topicId,
          subtopicId: input.subtopicId ?? null,
          objectiveId: input.objectiveId ?? null,
          authorId: user.id,
          difficulty: input.difficulty,
          stem: input.stem,
          explanation: input.explanation,
          estimatedSeconds: input.estimatedSeconds,
          copyrightStatus: input.copyrightStatus,
          sourceId: source?.id ?? null,
          status: "DRAFT",
          options: {
            create: input.options.map((option, index) => ({
              text: option.text,
              isCorrect: option.isCorrect,
              sortOrder: index,
            })),
          },
          translations: {
            create: input.translations.map((translation) => ({
              locale: translation.locale,
              stem: translation.stem,
              explanation: translation.explanation,
            })),
          },
          tags: {
            create: input.tags.map((tag) => ({
              tag: {
                connectOrCreate: {
                  where: { slug: tag.toLowerCase().replace(/\s+/g, "-") },
                  create: { slug: tag.toLowerCase().replace(/\s+/g, "-"), name: tag },
                },
              },
            })),
          },
        },
        include: { options: true },
      });

      const correct = created.options.find((option) => option.isCorrect);
      if (!correct) throw new BadRequestException("Exactly one option must be correct.");

      await tx.question.update({
        where: { id: created.id },
        data: { correctOptionId: correct.id },
      });

      await tx.questionVersion.create({
        data: {
          questionId: created.id,
          version: 1,
          createdById: user.id,
          snapshot: {
            stem: input.stem,
            explanation: input.explanation,
            options: input.options,
            difficulty: input.difficulty,
            translations: input.translations,
          },
        },
      });

      return created;
    });

    await this.audit.record(
      {
        actorId: user.id,
        actorRole: user.roles[0] ?? "CONTRIBUTOR",
        action: "question.created",
        targetType: "Question",
        targetId: question.id,
        after: { publicId, topicId: input.topicId, difficulty: input.difficulty },
      },
      request,
    );

    return { id: question.id, publicId, status: "DRAFT" };
  }

  async update(
    user: SessionUser,
    questionId: string,
    input: CreateQuestionInput,
    request: RequestWithContext,
  ) {
    const question = await this.prisma.question.findUnique({ where: { id: questionId } });
    if (!question || question.deletedAt) throw new NotFoundException("Question not found.");

    const editAny = can(user.roles, "question:edit_any");
    if (question.authorId !== user.id && !editAny) {
      throw new ForbiddenException("Only the author can edit this question.");
    }
    if (question.status === "PUBLISHED") {
      throw new BadRequestException(
        "Published questions are immutable. Unpublish and create a revision instead.",
      );
    }
    if (question.status === "ARCHIVED") {
      throw new BadRequestException("Archived questions cannot be edited.");
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const source = input.source
        ? await tx.questionSource.create({
            data: {
              title: input.source.title,
              url: input.source.url,
              publisher: input.source.publisher,
              year: input.source.year,
            },
          })
        : null;

      await tx.questionOption.deleteMany({ where: { questionId } });
      await tx.questionTranslation.deleteMany({ where: { questionId } });
      await tx.questionTag.deleteMany({ where: { questionId } });

      const saved = await tx.question.update({
        where: { id: questionId },
        data: {
          topicId: input.topicId,
          subtopicId: input.subtopicId ?? null,
          objectiveId: input.objectiveId ?? null,
          difficulty: input.difficulty,
          stem: input.stem,
          explanation: input.explanation,
          estimatedSeconds: input.estimatedSeconds,
          copyrightStatus: input.copyrightStatus,
          sourceId: source?.id ?? null,
          version: { increment: 1 },
          status: "DRAFT",
          options: {
            create: input.options.map((option, index) => ({
              text: option.text,
              isCorrect: option.isCorrect,
              sortOrder: index,
            })),
          },
          translations: {
            create: input.translations.map((translation) => ({
              locale: translation.locale,
              stem: translation.stem,
              explanation: translation.explanation,
            })),
          },
        },
        include: { options: true },
      });

      const correct = saved.options.find((option) => option.isCorrect);
      if (!correct) throw new BadRequestException("Exactly one option must be correct.");

      await tx.question.update({
        where: { id: saved.id },
        data: { correctOptionId: correct.id },
      });

      for (const tag of input.tags) {
        const slug = tag.toLowerCase().replace(/\s+/g, "-");
        await tx.tag.upsert({ where: { slug }, update: {}, create: { slug, name: tag } });
        const row = await tx.tag.findUnique({ where: { slug } });
        if (row) {
          await tx.questionTag.create({ data: { questionId, tagId: row.id } });
        }
      }

      await tx.questionVersion.create({
        data: {
          questionId,
          version: saved.version,
          createdById: user.id,
          snapshot: {
            stem: input.stem,
            explanation: input.explanation,
            options: input.options,
            difficulty: input.difficulty,
            translations: input.translations,
          },
        },
      });

      return saved;
    });

    await this.audit.record(
      {
        actorId: user.id,
        actorRole: user.roles[0] ?? "CONTRIBUTOR",
        action: "question.updated",
        targetType: "Question",
        targetId: questionId,
        before: { version: question.version, status: question.status },
        after: { version: updated.version, status: updated.status },
      },
      request,
    );

    return { id: updated.id, publicId: updated.publicId, status: updated.status, version: updated.version };
  }

  async transition(
    user: SessionUser,
    questionId: string,
    input: QuestionTransitionInput,
    request: RequestWithContext,
  ) {
    const question = await this.prisma.question.findUnique({ where: { id: questionId } });
    if (!question || question.deletedAt) throw new NotFoundException("Question not found.");

    const nextStatus = TRANSITIONS[question.status]?.[input.action];
    if (!nextStatus) {
      throw new BadRequestException(
        `Action '${input.action}' is not allowed from status ${question.status}.`,
      );
    }

    const required = ACTION_PERMISSION[input.action];
    if (required && !can(user.roles, required)) {
      throw new ForbiddenException("Your role does not permit this transition.");
    }
    if (!required && question.authorId !== user.id && !can(user.roles, "question:edit_any")) {
      throw new ForbiddenException("Only the author can submit this question for review.");
    }

    if (
      (input.action === "approve" || input.action === "publish") &&
      question.authorId === user.id
    ) {
      throw new ForbiddenException("Authors cannot approve or publish their own questions.");
    }

    if (input.action === "request_revision" || input.action === "reject") {
      if (!input.notes || input.notes.trim().length < 5) {
        throw new BadRequestException("Review notes are required for this action.");
      }
    }

    const decision = input.action.toUpperCase() as ReviewDecision;

    await this.prisma.$transaction([
      this.prisma.question.update({
        where: { id: questionId },
        data: {
          status: nextStatus,
          reviewerId: user.id,
          ...(input.action === "publish" ? { publishedAt: new Date() } : {}),
        },
      }),
      this.prisma.questionReview.create({
        data: {
          questionId,
          reviewerId: user.id,
          decision,
          notes: input.notes,
        },
      }),
      this.prisma.auditLog.create({
        data: {
          actorId: user.id,
          actorRole: user.roles[0] ?? "REVIEWER",
          action: `question.${input.action}`,
          targetType: "Question",
          targetId: questionId,
          before: { status: question.status },
          after: { status: nextStatus },
          requestId: request.requestId,
        },
      }),
    ]);

    return { id: questionId, status: nextStatus };
  }

  /* ───────────────────────────── Assets ───────────────────────────── */

  async addAsset(
    user: SessionUser,
    questionId: string,
    file:
      | { buffer: Buffer; mimetype: string; originalname: string; size: number }
      | undefined,
    altText: string,
    request: RequestWithContext,
  ) {
    if (!file) throw new BadRequestException("Attach an image in the 'file' field.");
    if (!this.storage.enabled) {
      throw new ServiceUnavailableException(
        "Asset storage is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.",
      );
    }
    const extension = assetExtensionFor(file.mimetype);
    if (!extension) {
      throw new BadRequestException("Only PNG, JPEG and WebP images are supported.");
    }
    if (file.size <= 0 || file.size > ASSET_MAX_BYTES) {
      throw new BadRequestException(
        `Images must be at most ${Math.floor(ASSET_MAX_BYTES / (1024 * 1024))} MB.`,
      );
    }

    const question = await this.prisma.question.findUnique({
      where: { id: questionId },
      select: { id: true, publicId: true, authorId: true, status: true, deletedAt: true },
    });
    if (!question || question.deletedAt) throw new NotFoundException("Question not found.");
    this.assertAssetEditable(user, question);

    const existing = await this.prisma.questionAsset.count({ where: { questionId } });
    if (existing >= ASSET_MAX_PER_QUESTION) {
      throw new BadRequestException(
        `A question can have at most ${ASSET_MAX_PER_QUESTION} images.`,
      );
    }

    const key = questionAssetKey(questionId, extension);
    await this.storage.uploadObject({
      key,
      body: file.buffer,
      contentType: file.mimetype,
    });

    let asset: {
      id: string;
      createdAt: Date;
    };
    try {
      asset = await this.prisma.questionAsset.create({
        data: {
          questionId,
          storageKey: key,
          mimeType: file.mimetype,
          altText,
          checksum: createHash("sha256").update(file.buffer).digest("hex"),
        },
        select: { id: true, createdAt: true },
      });
    } catch (error) {
      // Do not leave an orphaned object (and no row pointing at it) if the insert fails.
      await this.storage.removeObject(key);
      throw error;
    }

    await this.audit.record(
      {
        actorId: user.id,
        actorRole: user.roles[0] ?? "CONTRIBUTOR",
        action: "question.asset_added",
        targetType: "Question",
        targetId: questionId,
        after: { assetId: asset.id, mimeType: file.mimetype, bytes: file.size },
      },
      request,
    );

    return {
      id: asset.id,
      questionId,
      mimeType: file.mimetype,
      altText,
      url: await this.storage.signedUrl(key),
      expiresInSeconds: this.storage.configuredUrlTtlSeconds,
      createdAt: asset.createdAt,
    };
  }

  async removeAsset(
    user: SessionUser,
    questionId: string,
    assetId: string,
    request: RequestWithContext,
  ) {
    const asset = await this.prisma.questionAsset.findFirst({
      where: { id: assetId, questionId },
      include: {
        question: {
          select: { id: true, authorId: true, status: true, deletedAt: true },
        },
      },
    });
    if (!asset) throw new NotFoundException("Image not found.");
    if (asset.question.deletedAt) throw new NotFoundException("Question not found.");
    this.assertAssetEditable(user, asset.question);

    await this.prisma.questionAsset.delete({ where: { id: asset.id } });
    await this.storage.removeObject(asset.storageKey);

    await this.audit.record(
      {
        actorId: user.id,
        actorRole: user.roles[0] ?? "CONTRIBUTOR",
        action: "question.asset_removed",
        targetType: "Question",
        targetId: questionId,
        before: { assetId: asset.id, storageKey: asset.storageKey },
      },
      request,
    );

    return { id: asset.id, deleted: true };
  }

  private assertAssetEditable(
    user: SessionUser,
    question: { authorId: string; status: QuestionStatus },
  ): void {
    if (question.authorId !== user.id && !can(user.roles, "question:edit_any")) {
      throw new ForbiddenException("Only the author can change this question's images.");
    }
    if (question.status === "PUBLISHED" || question.status === "ARCHIVED") {
      throw new BadRequestException(
        "Published or archived questions are immutable. Unpublish and create a revision instead.",
      );
    }
  }

  async listForReview(query: {
    status?: string;
    cursor?: string;
    limit: number;
    examSlug?: string;
  }) {
    const questions = await this.prisma.question.findMany({
      where: {
        deletedAt: null,
        ...(query.status ? { status: query.status as QuestionStatus } : {}),
        ...(query.examSlug
          ? {
              topic: {
                section: { subject: { syllabusVersion: { exam: { slug: query.examSlug } } } },
              },
            }
          : {}),
      },
      orderBy: [{ updatedAt: "asc" }, { id: "asc" }],
      take: query.limit + 1,
      ...(query.cursor ? { cursor: { id: query.cursor }, skip: 1 } : {}),
      include: {
        topic: { select: { name: true } },
        author: { select: { email: true } },
        _count: { select: { reports: { where: { status: "OPEN" } } } },
      },
    });

    const hasMore = questions.length > query.limit;
    const page = hasMore ? questions.slice(0, query.limit) : questions;

    return {
      questions: page.map((question) => ({
        id: question.id,
        publicId: question.publicId,
        stem: question.stem.slice(0, 180),
        status: question.status,
        difficulty: question.difficulty,
        topicName: question.topic.name,
        author: maskEmail(question.author.email),
        openReports: question._count.reports,
        updatedAt: question.updatedAt,
      })),
      nextCursor: hasMore ? (page[page.length - 1]?.id ?? null) : null,
    };
  }

  async getForEditing(questionId: string) {
    const question = await this.prisma.question.findUnique({
      where: { id: questionId },
      include: {
        options: { orderBy: { sortOrder: "asc" } },
        translations: true,
        tags: { include: { tag: true } },
        source: true,
        topic: { select: { id: true, name: true } },
        reviews: { orderBy: { createdAt: "desc" }, take: 10 },
        versions: { orderBy: { version: "desc" }, take: 10, select: { version: true, createdAt: true } },
        assets: { orderBy: { createdAt: "asc" } },
      },
    });
    if (!question || question.deletedAt) throw new NotFoundException("Question not found.");

    const urls = await this.storage.signedUrls(
      question.assets.map((asset) => asset.storageKey),
    );
    return {
      ...question,
      assets: question.assets.map((asset) => ({
        id: asset.id,
        mimeType: asset.mimeType,
        altText: asset.altText,
        width: asset.width,
        height: asset.height,
        url: urls.get(asset.storageKey) ?? null,
        createdAt: asset.createdAt,
      })),
    };
  }

  async report(user: SessionUser, questionId: string, input: ReportQuestionInput) {
    const question = await this.prisma.question.findFirst({
      where: { id: questionId, status: "PUBLISHED", deletedAt: null },
      select: { id: true },
    });
    if (!question) throw new NotFoundException("Question not found.");
    const report = await this.prisma.questionReport.create({
      data: {
        questionId,
        userId: user.id,
        reason: input.reason,
        details: input.details,
      },
      select: { id: true, createdAt: true },
    });
    return report;
  }

  async listReports() {
    const reports = await this.prisma.questionReport.findMany({
      where: { status: { in: ["OPEN", "TRIAGED"] } },
      orderBy: { createdAt: "asc" },
      take: 50,
      include: {
        question: { select: { id: true, publicId: true, stem: true } },
        user: { select: { email: true } },
      },
    });
    return {
      reports: reports.map((report) => ({
        id: report.id,
        reason: report.reason,
        details: report.details,
        status: report.status,
        createdAt: report.createdAt,
        question: {
          id: report.question.id,
          publicId: report.question.publicId,
          stem: report.question.stem.slice(0, 160),
        },
        reporter: report.user.email,
      })),
    };
  }

  async resolveReport(reportId: string, status: "TRIAGED" | "RESOLVED" | "DISMISSED", notes: string, user: SessionUser) {
    const report = await this.prisma.questionReport.update({
      where: { id: reportId },
      data: {
        status,
        resolutionNotes: notes,
        resolvedById: status === "RESOLVED" || status === "DISMISSED" ? user.id : null,
      },
    });
    return { id: report.id, status: report.status };
  }
}
