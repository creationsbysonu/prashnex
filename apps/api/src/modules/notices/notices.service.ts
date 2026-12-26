import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { randomUUID } from "node:crypto";
import { AuditService } from "../../common/audit.service";
import type { RequestWithContext, SessionUser } from "../../common/request-types";
import { PrismaService } from "../../infra/prisma.service";
import { SupabaseStorageService } from "../../infra/supabase-storage.service";

/** Vercel Functions reject request bodies above 4.5 MB, so attachments are capped at 4 MB. */
export const NOTICE_ATTACHMENT_MAX_BYTES = 4 * 1024 * 1024;

export const NOTICE_ALLOWED_MIME: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
  "application/pdf": "pdf",
  "application/msword": "doc",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
  "application/vnd.ms-excel": "xls",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "xlsx",
  "application/vnd.ms-powerpoint": "ppt",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation": "pptx",
  "text/plain": "txt",
};

export interface UploadedAttachment {
  buffer: Buffer;
  mimetype: string;
  originalname: string;
  size: number;
}

@Injectable()
export class NoticesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: SupabaseStorageService,
    private readonly audit: AuditService,
  ) {}

  async listPublished() {
    const notices = await this.prisma.notice.findMany({
      where: { status: "PUBLISHED" },
      orderBy: [{ pinned: "desc" }, { publishedAt: "desc" }, { createdAt: "desc" }],
      take: 100,
    });
    return { notices: notices.map((notice) => this.toPublic(notice)) };
  }

  async listForAdmin() {
    const notices = await this.prisma.notice.findMany({
      orderBy: [{ pinned: "desc" }, { createdAt: "desc" }],
      include: { author: { select: { email: true } } },
    });
    return {
      notices: notices.map((notice) => ({
        ...this.toPublic(notice),
        author: notice.author?.email ?? null,
        attachmentKey: notice.attachmentKey,
        createdAt: notice.createdAt,
      })),
    };
  }

  async create(
    actor: SessionUser,
    input: { title: string; body: string; category: string; status: "DRAFT" | "PUBLISHED"; pinned: boolean },
    file: UploadedAttachment | undefined,
    request: RequestWithContext,
  ) {
    let attachment: {
      attachmentKey: string;
      attachmentName: string;
      attachmentMime: string;
      attachmentSize: number;
    } | null = null;

    if (file) {
      if (file.size <= 0 || file.size > NOTICE_ATTACHMENT_MAX_BYTES) {
        throw new BadRequestException(
          `Attachment must be at most ${Math.floor(NOTICE_ATTACHMENT_MAX_BYTES / (1024 * 1024))} MB.`,
        );
      }
      const extension = NOTICE_ALLOWED_MIME[file.mimetype.toLowerCase()];
      if (!extension) {
        throw new BadRequestException(
          "Unsupported attachment type. Use PNG, JPEG, WebP, GIF, PDF, Word, Excel, PowerPoint or TXT.",
        );
      }
      const key = `notices/${randomUUID()}.${extension}`;
      await this.storage.uploadPublicObject({ key, body: file.buffer, contentType: file.mimetype });
      attachment = {
        attachmentKey: key,
        attachmentName: file.originalname.slice(0, 255),
        attachmentMime: file.mimetype,
        attachmentSize: file.size,
      };
    }

    const notice = await this.prisma.notice.create({
      data: {
        title: input.title,
        body: input.body,
        category: input.category,
        status: input.status,
        pinned: input.pinned,
        authorId: actor.id,
        publishedAt: input.status === "PUBLISHED" ? new Date() : null,
        ...(attachment ?? {}),
      },
    });

    await this.audit.record(
      {
        actorId: actor.id,
        actorRole: actor.roles[0] ?? "ADMIN",
        action: "notice.created",
        targetType: "Notice",
        targetId: notice.id,
        after: { title: notice.title, status: notice.status, pinned: notice.pinned },
      },
      request,
    );

    return this.toPublic(notice);
  }

  async update(
    actor: SessionUser,
    id: string,
    input: {
      title?: string;
      body?: string;
      category?: string;
      status?: "DRAFT" | "PUBLISHED";
      pinned?: boolean;
      removeAttachment?: boolean;
    },
    file: UploadedAttachment | undefined,
    request: RequestWithContext,
  ) {
    const existing = await this.prisma.notice.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException("Notice not found.");

    let attachment: {
      attachmentKey: string;
      attachmentName: string;
      attachmentMime: string;
      attachmentSize: number;
    } | null = null;
    let replacedKey: string | null = null;

    if (file) {
      if (file.size <= 0 || file.size > NOTICE_ATTACHMENT_MAX_BYTES) {
        throw new BadRequestException(
          `Attachment must be at most ${Math.floor(NOTICE_ATTACHMENT_MAX_BYTES / (1024 * 1024))} MB.`,
        );
      }
      const extension = NOTICE_ALLOWED_MIME[file.mimetype.toLowerCase()];
      if (!extension) {
        throw new BadRequestException(
          "Unsupported attachment type. Use PNG, JPEG, WebP, GIF, PDF, Word, Excel, PowerPoint or TXT.",
        );
      }
      const key = `notices/${randomUUID()}.${extension}`;
      await this.storage.uploadPublicObject({ key, body: file.buffer, contentType: file.mimetype });
      attachment = {
        attachmentKey: key,
        attachmentName: file.originalname.slice(0, 255),
        attachmentMime: file.mimetype,
        attachmentSize: file.size,
      };
      replacedKey = existing.attachmentKey;
    } else if (input.removeAttachment && existing.attachmentKey) {
      replacedKey = existing.attachmentKey;
    }

    const nextStatus = input.status ?? existing.status;
    const notice = await this.prisma.notice.update({
      where: { id },
      data: {
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.body !== undefined ? { body: input.body } : {}),
        ...(input.category !== undefined ? { category: input.category } : {}),
        ...(input.status !== undefined ? { status: input.status } : {}),
        ...(input.pinned !== undefined ? { pinned: input.pinned } : {}),
        ...(input.status === "PUBLISHED" && !existing.publishedAt
          ? { publishedAt: new Date() }
          : {}),
        ...(attachment
          ? attachment
          : input.removeAttachment
            ? {
                attachmentKey: null,
                attachmentName: null,
                attachmentMime: null,
                attachmentSize: null,
              }
            : {}),
      },
    });

    if (replacedKey && replacedKey !== notice.attachmentKey) {
      await this.storage.removePublicObject(replacedKey);
    }

    await this.audit.record(
      {
        actorId: actor.id,
        actorRole: actor.roles[0] ?? "ADMIN",
        action: "notice.updated",
        targetType: "Notice",
        targetId: id,
        before: {
          title: existing.title,
          category: existing.category,
          status: existing.status,
          pinned: existing.pinned,
        },
        after: {
          title: notice.title,
          category: notice.category,
          status: nextStatus,
          pinned: notice.pinned,
        },
      },
      request,
    );

    return this.toPublic(notice);
  }

  async remove(actor: SessionUser, id: string, request: RequestWithContext) {
    const existing = await this.prisma.notice.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException("Notice not found.");
    await this.prisma.notice.delete({ where: { id } });
    if (existing.attachmentKey) {
      await this.storage.removePublicObject(existing.attachmentKey);
    }
    await this.audit.record(
      {
        actorId: actor.id,
        actorRole: actor.roles[0] ?? "ADMIN",
        action: "notice.deleted",
        targetType: "Notice",
        targetId: id,
        before: { title: existing.title },
      },
      request,
    );
    return { deleted: true };
  }

  private toPublic(notice: {
    id: string;
    title: string;
    body: string;
    category: string;
    status: string;
    pinned: boolean;
    attachmentKey: string | null;
    attachmentName: string | null;
    attachmentMime: string | null;
    attachmentSize: number | null;
    publishedAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
  }) {
    return {
      id: notice.id,
      title: notice.title,
      body: notice.body,
      category: notice.category,
      status: notice.status,
      pinned: notice.pinned,
      attachmentUrl: notice.attachmentKey ? this.storage.publicObjectUrl(notice.attachmentKey) : null,
      attachmentName: notice.attachmentName,
      attachmentMime: notice.attachmentMime,
      attachmentSize: notice.attachmentSize,
      publishedAt: notice.publishedAt,
      createdAt: notice.createdAt,
      updatedAt: notice.updatedAt,
    };
  }
}
