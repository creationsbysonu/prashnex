import { Body, Controller, Get, Param, Patch, Query, Req } from "@nestjs/common";
import { z } from "zod";
import { CurrentUser, RequirePermissions } from "../../common/decorators";
import type { RequestWithContext, SessionUser } from "../../common/request-types";
import { ZodPipe } from "../../common/zod.pipe";
import { AdminService } from "./admin.service";

const usersQuerySchema = z.object({
  search: z.string().trim().max(120).optional(),
  status: z.enum(["ACTIVE", "DISABLED"]).optional(),
  cursor: z.string().max(80).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

const auditQuerySchema = z.object({
  cursor: z.string().max(80).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(25),
});

const flagSchema = z.object({
  enabled: z.boolean().optional(),
  rolloutPercentage: z.number().int().min(0).max(100).optional(),
});

const userStatusSchema = z.object({
  status: z.enum(["ACTIVE", "DISABLED"]),
});

@Controller("admin")
export class AdminController {
  constructor(private readonly admin: AdminService) {}

  @RequirePermissions("analytics:read")
  @Get("overview")
  overview() {
    return this.admin.overview();
  }

  @RequirePermissions("user:read_limited")
  @Get("users")
  users(@Query(new ZodPipe(usersQuerySchema)) query: z.infer<typeof usersQuerySchema>) {
    return this.admin.users(query);
  }

  @RequirePermissions("user:manage")
  @Patch("users/:id/status")
  updateUserStatus(
    @CurrentUser() user: SessionUser,
    @Param("id") id: string,
    @Body(new ZodPipe(userStatusSchema)) body: z.infer<typeof userStatusSchema>,
    @Req() request: RequestWithContext,
  ) {
    return this.admin.updateUserStatus(user, id, body.status, request);
  }

  @RequirePermissions("flag:manage")
  @Get("flags")
  flags() {
    return this.admin.flags();
  }

  @RequirePermissions("flag:manage")
  @Patch("flags/:key")
  updateFlag(
    @CurrentUser() user: SessionUser,
    @Param("key") key: string,
    @Body(new ZodPipe(flagSchema)) body: z.infer<typeof flagSchema>,
    @Req() request: RequestWithContext,
  ) {
    return this.admin.updateFlag(user, key, body, request);
  }

  @RequirePermissions("audit:read")
  @Get("audit")
  audit(@Query(new ZodPipe(auditQuerySchema)) query: z.infer<typeof auditQuerySchema>) {
    return this.admin.auditLogs(query);
  }
}
