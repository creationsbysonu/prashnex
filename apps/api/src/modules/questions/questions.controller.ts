import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Query,
  Req,
  UploadedFile,
  UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { z } from "zod";
import {
  createQuestionSchema,
  questionTransitionSchema,
  reportQuestionSchema,
} from "@prashnex/types";
import {
  CurrentUser,
  RateLimit,
  RequirePermissions,
} from "../../common/decorators";
import type { RequestWithContext, SessionUser } from "../../common/request-types";
import { ZodPipe } from "../../common/zod.pipe";
import { QuestionsService } from "./questions.service";
import { ASSET_MAX_BYTES } from "./question-assets";

const listQuerySchema = z.object({
  status: z.string().max(30).optional(),
  examSlug: z.string().max(64).optional(),
  cursor: z.string().max(80).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(25),
});

const resolveReportSchema = z.object({
  status: z.enum(["TRIAGED", "RESOLVED", "DISMISSED"]),
  notes: z.string().trim().min(5).max(2000),
});

const assetUploadMetaSchema = z.object({
  altText: z.string().trim().min(3).max(300),
});

/** Multer puts the parsed file here; typing locally avoids a separate @types/multer dependency. */
interface UploadedImage {
  buffer: Buffer;
  mimetype: string;
  originalname: string;
  size: number;
}

@Controller("questions")
export class QuestionsController {
  constructor(private readonly questions: QuestionsService) {}

  @RequirePermissions("question:create")
  @Post()
  @RateLimit({ limit: 60, windowMs: 60_000, scope: "user" })
  create(
    @CurrentUser() user: SessionUser,
    @Body(new ZodPipe(createQuestionSchema)) body: z.infer<typeof createQuestionSchema>,
    @Req() request: RequestWithContext,
  ) {
    return this.questions.create(user, body, request);
  }

  @RequirePermissions("question:review")
  @Get()
  list(@Query(new ZodPipe(listQuerySchema)) query: z.infer<typeof listQuerySchema>) {
    return this.questions.listForReview(query);
  }

  @RequirePermissions("question:review")
  @Get("reports")
  reports() {
    return this.questions.listReports();
  }

  @RequirePermissions("question:report:triage")
  @Patch("reports/:id")
  resolveReport(
    @CurrentUser() user: SessionUser,
    @Param("id") id: string,
    @Body(new ZodPipe(resolveReportSchema)) body: z.infer<typeof resolveReportSchema>,
  ) {
    return this.questions.resolveReport(id, body.status, body.notes, user);
  }

  @Post(":id/report")
  @RateLimit({ limit: 5, windowMs: 60_000, scope: "user" })
  report(
    @CurrentUser() user: SessionUser,
    @Param("id") id: string,
    @Body(new ZodPipe(reportQuestionSchema)) body: z.infer<typeof reportQuestionSchema>,
  ) {
    return this.questions.report(user, id, body);
  }

  @RequirePermissions("question:review")
  @Get(":id")
  get(@Param("id") id: string) {
    return this.questions.getForEditing(id);
  }

  @RequirePermissions("question:edit_own")
  @Put(":id")
  update(
    @CurrentUser() user: SessionUser,
    @Param("id") id: string,
    @Body(new ZodPipe(createQuestionSchema)) body: z.infer<typeof createQuestionSchema>,
    @Req() request: RequestWithContext,
  ) {
    return this.questions.update(user, id, body, request);
  }

  @RequirePermissions("question:review")
  @Post(":id/transitions")
  transition(
    @CurrentUser() user: SessionUser,
    @Param("id") id: string,
    @Body(new ZodPipe(questionTransitionSchema)) body: z.infer<typeof questionTransitionSchema>,
    @Req() request: RequestWithContext,
  ) {
    return this.questions.transition(user, id, body, request);
  }

  @RequirePermissions("question:edit_own")
  @Post(":id/assets")
  @RateLimit({ limit: 20, windowMs: 60_000, scope: "user" })
  @UseInterceptors(
    FileInterceptor("file", {
      limits: { fileSize: ASSET_MAX_BYTES, files: 1, fields: 4 },
    }),
  )
  uploadAsset(
    @CurrentUser() user: SessionUser,
    @Param("id") id: string,
    @UploadedFile() file: UploadedImage | undefined,
    @Body(new ZodPipe(assetUploadMetaSchema)) body: z.infer<typeof assetUploadMetaSchema>,
    @Req() request: RequestWithContext,
  ) {
    return this.questions.addAsset(user, id, file, body.altText, request);
  }

  @RequirePermissions("question:edit_own")
  @Delete(":id/assets/:assetId")
  removeAsset(
    @CurrentUser() user: SessionUser,
    @Param("id") id: string,
    @Param("assetId") assetId: string,
    @Req() request: RequestWithContext,
  ) {
    return this.questions.removeAsset(user, id, assetId, request);
  }
}
