import { Body, Controller, Delete, Get, Param, Patch, Post, Req } from "@nestjs/common";
import { z } from "zod";
import { CurrentUser, RateLimit, RequirePermissions } from "../../common/decorators";
import type { RequestWithContext, SessionUser } from "../../common/request-types";
import { ZodPipe } from "../../common/zod.pipe";
import { EXAM_NOTE_CATEGORIES, ExamNotesService } from "./exam-notes.service";

const boolFlag = z
  .union([z.boolean(), z.string()])
  .transform((value) => value === true || value === "true" || value === "1" || value === "on");

const nullableSlug = z.string().trim().max(120).nullable().optional();

const uploadUrlSchema = z.object({
  examSlug: z.string().trim().min(1).max(64),
  fileName: z.string().trim().min(1).max(255),
  contentType: z.string().trim().min(3).max(100),
  size: z.coerce.number().int().min(1),
});

const categorySchema = z.enum(EXAM_NOTE_CATEGORIES);

const createSchema = z.object({
  examSlug: z.string().trim().min(1).max(64),
  subjectSlug: nullableSlug,
  sectionSlug: nullableSlug,
  title: z.string().trim().min(2).max(200),
  description: nullableSlug,
  category: categorySchema.default("notes"),
  key: z.string().trim().min(10).max(512),
  fileName: z.string().trim().min(1).max(255),
  mimeType: z.string().trim().min(3).max(100),
  size: z.coerce.number().int().min(1),
  isPublished: boolFlag.optional(),
});

const updateSchema = z.object({
  examSlug: z.string().trim().min(1).max(64).optional(),
  subjectSlug: nullableSlug,
  sectionSlug: nullableSlug,
  title: z.string().trim().min(2).max(200).optional(),
  description: nullableSlug,
  category: categorySchema.optional(),
  isPublished: boolFlag.optional(),
  key: z.string().trim().min(10).max(512).optional(),
  fileName: z.string().trim().min(1).max(255).optional(),
  mimeType: z.string().trim().min(3).max(100).optional(),
  size: z.coerce.number().int().min(1).optional(),
});

@Controller("admin/exam-notes")
export class AdminExamNotesController {
  constructor(private readonly notes: ExamNotesService) {}

  @RequirePermissions("exam:manage")
  @Get()
  list() {
    return this.notes.listForAdmin();
  }

  @RequirePermissions("exam:manage")
  @Post("upload-url")
  @RateLimit({ limit: 60, windowMs: 60_000, scope: "user" })
  uploadUrl(@Body(new ZodPipe(uploadUrlSchema)) body: z.infer<typeof uploadUrlSchema>) {
    return this.notes.createUploadUrl(body);
  }

  @RequirePermissions("exam:manage")
  @Post()
  @RateLimit({ limit: 60, windowMs: 60_000, scope: "user" })
  create(
    @CurrentUser() user: SessionUser,
    @Body(new ZodPipe(createSchema)) body: z.infer<typeof createSchema>,
    @Req() request: RequestWithContext,
  ) {
    return this.notes.create(user, body, request);
  }

  @RequirePermissions("exam:manage")
  @Patch(":id")
  update(
    @CurrentUser() user: SessionUser,
    @Param("id") id: string,
    @Body(new ZodPipe(updateSchema)) body: z.infer<typeof updateSchema>,
    @Req() request: RequestWithContext,
  ) {
    return this.notes.update(user, id, body, request);
  }

  @RequirePermissions("exam:manage")
  @Delete(":id")
  remove(
    @CurrentUser() user: SessionUser,
    @Param("id") id: string,
    @Req() request: RequestWithContext,
  ) {
    return this.notes.remove(user, id, request);
  }
}
