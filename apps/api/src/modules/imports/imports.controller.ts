import { Body, Controller, Get, Post, Req } from "@nestjs/common";
import { z } from "zod";
import { CurrentUser, RateLimit, RequirePermissions } from "../../common/decorators";
import type { RequestWithContext, SessionUser } from "../../common/request-types";
import { ZodPipe } from "../../common/zod.pipe";
import { ImportsService } from "./imports.service";

const importSchema = z.object({
  fileName: z.string().trim().min(1).max(255),
  examSlug: z.string().trim().max(64).optional(),
  csv: z.string().min(1).max(1_500_000),
  dryRun: z.boolean().default(true),
});

@Controller("admin/imports")
export class ImportsController {
  constructor(private readonly imports: ImportsService) {}

  @RequirePermissions("question:import")
  @Post("preview")
  @RateLimit({ limit: 20, windowMs: 60_000, scope: "user" })
  preview(@Body(new ZodPipe(importSchema)) body: z.infer<typeof importSchema>) {
    return this.imports.preview({
      fileName: body.fileName,
      csv: body.csv,
      examSlug: body.examSlug,
    });
  }

  @RequirePermissions("question:import")
  @Post()
  @RateLimit({ limit: 10, windowMs: 60_000, scope: "user" })
  commit(
    @CurrentUser() user: SessionUser,
    @Body(new ZodPipe(importSchema)) body: z.infer<typeof importSchema>,
    @Req() request: RequestWithContext,
  ) {
    return this.imports.commit(
      user,
      { fileName: body.fileName, csv: body.csv, examSlug: body.examSlug },
      request,
    );
  }

  @RequirePermissions("question:import")
  @Get()
  list() {
    return this.imports.list();
  }
}
