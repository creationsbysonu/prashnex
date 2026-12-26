import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { randomUUID } from "node:crypto";
import { AuditService } from "../../common/audit.service";
import type { RequestWithContext, SessionUser } from "../../common/request-types";
import { PrismaService } from "../../infra/prisma.service";
import { SupabaseStorageService } from "../../infra/supabase-storage.service";
import { NOTICE_ALLOWED_MIME } from "../notices/notices.service";

/** Supabase `study-notes` bucket allows files up to 50 MB. */
export const EXAM_NOTE_MAX_BYTES = 50 * 1024 * 1024;

export const EXAM_NOTE_CATEGORIES = [
  "notes",
  "revision",
  "syllabus",
  "question-bank",
  "past-papers",
  "guide",
] as const;

type ExamNoteCategory = (typeof EXAM_NOTE_CATEGORIES)[number];

const EXAM_NOTE_KEY_PATTERN =
  /^exam-notes\/[0-9a-f-]{36}\.(png|jpg|jpeg|webp|gif|pdf|doc|docx|xls|xlsx|ppt|pptx|txt)$/i;

@Injectable()
export class ExamNotesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: SupabaseStorageService,
    private readonly audit: AuditService,
  ) {}

  async createUploadUrl(input: {
    examSlug: string;
    fileName: string;
    contentType: string;
    size: number;
  }) {
    await this.assertExam(input.examSlug);
    const mime = input.contentType.toLowerCase();
    const extension = NOTICE_ALLOWED_MIME[mime];
    if (!extension) {
      throw new BadRequestException(
        "Unsupported file type. Use PDF, PNG, JPEG, WebP, GIF, Word, Excel, PowerPoint or TXT.",
      );
    }
    if (input.size <= 0 || input.size > EXAM_NOTE_MAX_BYTES) {
      throw new BadRequestException(
        `File must be at most ${Math.floor(EXAM_NOTE_MAX_BYTES / (1024 * 1024))} MB.`,
      );
    }
    const key = `exam-notes/${randomUUID()}.${extension}`;
    const { uploadUrl, publicUrl } = await this.storage.createPublicUploadUrl(key, mime);
    return { key, uploadUrl, publicUrl };
  }

  async listForAdmin() {
    const [notes, exams] = await Promise.all([
      this.prisma.examNote.findMany({
        orderBy: { createdAt: "desc" },
        include: { uploadedBy: { select: { email: true } } },
      }),
      this.prisma.exam.findMany({ select: { slug: true, name: true } }),
    ]);
    const examNames = new Map(exams.map((exam) => [exam.slug, exam.name]));
    return {
      notes: notes.map((note) => ({
        ...this.toDto(note),
        examName: examNames.get(note.examSlug) ?? note.examSlug,
        uploadedBy: note.uploadedBy?.email ?? null,
      })),
    };
  }

  async create(
    actor: SessionUser,
    input: {
      examSlug: string;
      subjectSlug?: string | null;
      sectionSlug?: string | null;
      title: string;
      description?: string | null;
      category?: string;
      key: string;
      fileName: string;
      mimeType: string;
      size: number;
      isPublished?: boolean;
    },
    request: RequestWithContext,
  ) {
    if (!EXAM_NOTE_KEY_PATTERN.test(input.key)) {
      throw new BadRequestException("Upload key is not a valid exam note file.");
    }
    const subjectSlug = normalizeSlug(input.subjectSlug);
    const sectionSlug = normalizeSlug(input.sectionSlug);
    await this.assertScope(input.examSlug, subjectSlug, sectionSlug);
    await this.assertUploadedExists(input.key);

    const note = await this.prisma.examNote.create({
      data: {
        examSlug: input.examSlug,
        subjectSlug,
        sectionSlug,
        title: input.title,
        description: normalizeSlug(input.description),
        category: input.category ?? "notes",
        storageKey: input.key,
        fileName: input.fileName.slice(0, 255),
        mimeType: input.mimeType,
        size: input.size,
        isPublished: input.isPublished ?? true,
        uploadedById: actor.id,
      },
      include: { uploadedBy: { select: { email: true } } },
    });

    await this.audit.record(
      {
        actorId: actor.id,
        actorRole: actor.roles[0] ?? "ADMIN",
        action: "exam_note.created",
        targetType: "ExamNote",
        targetId: note.id,
        after: {
          examSlug: note.examSlug,
          subjectSlug: note.subjectSlug,
          sectionSlug: note.sectionSlug,
          title: note.title,
          isPublished: note.isPublished,
        },
      },
      request,
    );

    return this.toDto(note);
  }

  async update(
    actor: SessionUser,
    id: string,
    input: {
      examSlug?: string;
      subjectSlug?: string | null;
      sectionSlug?: string | null;
      title?: string;
      description?: string | null;
      category?: string;
      isPublished?: boolean;
      key?: string;
      fileName?: string;
      mimeType?: string;
      size?: number;
    },
    request: RequestWithContext,
  ) {
    const existing = await this.prisma.examNote.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException("Note not found.");

    const examSlug = input.examSlug ?? existing.examSlug;
    const subjectSlug =
      input.subjectSlug !== undefined ? normalizeSlug(input.subjectSlug) : existing.subjectSlug;
    const sectionSlug =
      input.sectionSlug !== undefined ? normalizeSlug(input.sectionSlug) : existing.sectionSlug;
    await this.assertScope(examSlug, subjectSlug, sectionSlug);

    let replacedKey: string | null = null;
    if (input.key && input.key !== existing.storageKey) {
      if (!EXAM_NOTE_KEY_PATTERN.test(input.key)) {
        throw new BadRequestException("Upload key is not a valid exam note file.");
      }
      await this.assertUploadedExists(input.key);
      replacedKey = existing.storageKey;
    }

    const note = await this.prisma.examNote.update({
      where: { id },
      data: {
        examSlug,
        subjectSlug,
        sectionSlug,
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.description !== undefined
          ? { description: normalizeSlug(input.description) }
          : {}),
        ...(input.category !== undefined ? { category: input.category } : {}),
        ...(input.isPublished !== undefined ? { isPublished: input.isPublished } : {}),
        ...(input.key && input.key !== existing.storageKey
          ? {
              storageKey: input.key,
              ...(input.fileName ? { fileName: input.fileName.slice(0, 255) } : {}),
              ...(input.mimeType ? { mimeType: input.mimeType } : {}),
              ...(input.size ? { size: input.size } : {}),
            }
          : {}),
      },
      include: { uploadedBy: { select: { email: true } } },
    });

    if (replacedKey) await this.storage.removePublicObject(replacedKey);

    await this.audit.record(
      {
        actorId: actor.id,
        actorRole: actor.roles[0] ?? "ADMIN",
        action: "exam_note.updated",
        targetType: "ExamNote",
        targetId: id,
        before: {
          examSlug: existing.examSlug,
          subjectSlug: existing.subjectSlug,
          sectionSlug: existing.sectionSlug,
          title: existing.title,
          isPublished: existing.isPublished,
        },
        after: {
          examSlug: note.examSlug,
          subjectSlug: note.subjectSlug,
          sectionSlug: note.sectionSlug,
          title: note.title,
          isPublished: note.isPublished,
        },
      },
      request,
    );

    return this.toDto(note);
  }

  async remove(actor: SessionUser, id: string, request: RequestWithContext) {
    const existing = await this.prisma.examNote.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException("Note not found.");
    await this.prisma.examNote.delete({ where: { id } });
    await this.storage.removePublicObject(existing.storageKey);

    await this.audit.record(
      {
        actorId: actor.id,
        actorRole: actor.roles[0] ?? "ADMIN",
        action: "exam_note.deleted",
        targetType: "ExamNote",
        targetId: id,
        before: { examSlug: existing.examSlug, title: existing.title },
      },
      request,
    );
    return { deleted: true };
  }

  private async assertExam(examSlug: string) {
    const exam = await this.prisma.exam.findFirst({
      where: { slug: examSlug, isActive: true },
      select: { id: true },
    });
    if (!exam) throw new BadRequestException("Exam not found.");
  }

  private async assertScope(
    examSlug: string,
    subjectSlug: string | null,
    sectionSlug: string | null,
  ) {
    const exam = await this.prisma.exam.findFirst({
      where: { slug: examSlug, isActive: true },
      include: {
        versions: {
          where: { isActive: true },
          orderBy: { createdAt: "desc" },
          take: 1,
          include: {
            subjects: {
              where: { isActive: true },
              select: {
                slug: true,
                sections: { where: { isActive: true }, select: { slug: true } },
              },
            },
          },
        },
      },
    });
    if (!exam) throw new BadRequestException("Exam not found.");
    if (sectionSlug && !subjectSlug) {
      throw new BadRequestException("Choose a subject before choosing a section.");
    }
    if (!subjectSlug) return;
    const subject = exam.versions[0]?.subjects.find((entry) => entry.slug === subjectSlug);
    if (!subject) throw new BadRequestException("Subject not found in this exam.");
    if (sectionSlug && !subject.sections.some((section) => section.slug === sectionSlug)) {
      throw new BadRequestException("Section not found in this subject.");
    }
  }

  private async assertUploadedExists(key: string) {
    const url = this.storage.publicObjectUrl(key);
    try {
      const response = await fetch(url, { method: "HEAD" });
      if (!response.ok) throw new Error("missing");
    } catch {
      throw new BadRequestException("The uploaded file was not found. Please upload it again.");
    }
  }

  private toDto(note: {
    id: string;
    examSlug: string;
    subjectSlug: string | null;
    sectionSlug: string | null;
    title: string;
    description: string | null;
    category: string;
    storageKey: string;
    fileName: string;
    mimeType: string;
    size: number;
    isPublished: boolean;
    createdAt: Date;
    updatedAt: Date;
    uploadedBy?: { email: string } | null;
  }) {
    return {
      id: note.id,
      examSlug: note.examSlug,
      subjectSlug: note.subjectSlug,
      sectionSlug: note.sectionSlug,
      title: note.title,
      description: note.description,
      category: note.category,
      fileName: note.fileName,
      mimeType: note.mimeType,
      size: note.size,
      isPublished: note.isPublished,
      url: this.storage.publicObjectUrl(note.storageKey),
      uploadedBy: note.uploadedBy?.email ?? null,
      createdAt: note.createdAt,
      updatedAt: note.updatedAt,
    };
  }
}

function normalizeSlug(value: string | null | undefined): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function isExamNoteCategory(value: string): value is ExamNoteCategory {
  return (EXAM_NOTE_CATEGORIES as readonly string[]).includes(value);
}
