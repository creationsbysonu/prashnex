import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  Param,
  Patch,
  Post,
  Req,
  UploadedFile,
  UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { z } from "zod";
import { CurrentUser, Public, RateLimit, RequirePermissions } from "../../common/decorators";
import type { RequestWithContext, SessionUser } from "../../common/request-types";
import { ZodPipe } from "../../common/zod.pipe";
import {
  NOTICE_ATTACHMENT_MAX_BYTES,
  NoticesService,
  type UploadedAttachment,
} from "./notices.service";

const publishFlag = z
  .union([z.boolean(), z.string()])
  .transform((value) => value === true || value === "true" || value === "1" || value === "on");

const createNoticeSchema = z.object({
  title: z.string().trim().min(2).max(200),
  body: z.string().trim().min(2).max(20000),
  category: z.enum(["UPDATE", "BLOG", "ANNOUNCEMENT"]).default("UPDATE"),
  status: z.enum(["DRAFT", "PUBLISHED"]).default("PUBLISHED"),
  pinned: publishFlag.default(false),
});

const updateNoticeSchema = z.object({
  title: z.string().trim().min(2).max(200).optional(),
  body: z.string().trim().min(2).max(20000).optional(),
  category: z.enum(["UPDATE", "BLOG", "ANNOUNCEMENT"]).optional(),
  status: z.enum(["DRAFT", "PUBLISHED"]).optional(),
  pinned: publishFlag.optional(),
  removeAttachment: publishFlag.optional(),
});

@Controller("notices")
export class NoticesController {
  constructor(private readonly notices: NoticesService) {}

  @Public()
  @Get()
  @Header("Cache-Control", "public, s-maxage=60, stale-while-revalidate=300")
  list() {
    return this.notices.listPublished();
  }
}

@Controller("admin/notices")
export class AdminNoticesController {
  constructor(private readonly notices: NoticesService) {}

  @RequirePermissions("exam:manage")
  @Get()
  list() {
    return this.notices.listForAdmin();
  }

  @RequirePermissions("exam:manage")
  @Post()
  @RateLimit({ limit: 30, windowMs: 60_000, scope: "user" })
  @UseInterceptors(
    FileInterceptor("file", {
      limits: { fileSize: NOTICE_ATTACHMENT_MAX_BYTES, files: 1, fields: 8 },
    }),
  )
  create(
    @CurrentUser() user: SessionUser,
    @Body(new ZodPipe(createNoticeSchema)) body: z.infer<typeof createNoticeSchema>,
    @UploadedFile() file: UploadedAttachment | undefined,
    @Req() request: RequestWithContext,
  ) {
    return this.notices.create(user, body, file, request);
  }

  @RequirePermissions("exam:manage")
  @Patch(":id")
  @RateLimit({ limit: 60, windowMs: 60_000, scope: "user" })
  @UseInterceptors(
    FileInterceptor("file", {
      limits: { fileSize: NOTICE_ATTACHMENT_MAX_BYTES, files: 1, fields: 10 },
    }),
  )
  update(
    @CurrentUser() user: SessionUser,
    @Param("id") id: string,
    @Body(new ZodPipe(updateNoticeSchema)) body: z.infer<typeof updateNoticeSchema>,
    @UploadedFile() file: UploadedAttachment | undefined,
    @Req() request: RequestWithContext,
  ) {
    return this.notices.update(user, id, body, file, request);
  }

  @RequirePermissions("exam:manage")
  @Delete(":id")
  remove(
    @CurrentUser() user: SessionUser,
    @Param("id") id: string,
    @Req() request: RequestWithContext,
  ) {
    return this.notices.remove(user, id, request);
  }
}
