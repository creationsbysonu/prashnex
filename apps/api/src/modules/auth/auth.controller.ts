import { Body, Controller, Delete, Get, Param, Post, Query, Req, Res } from "@nestjs/common";
import type { Response } from "express";
import { z } from "zod";
import { env } from "../../config/env";
import { AuditService } from "../../common/audit.service";
import { CurrentUser, Public, RateLimit } from "../../common/decorators";
import type { RequestWithContext, SessionUser } from "../../common/request-types";
import { ZodPipe } from "../../common/zod.pipe";
import { AuthService, devSignInSchema } from "./auth.service";
import { clearCookieOptions, OAUTH_COOKIE, SessionService } from "./session.service";

const startQuerySchema = z.object({
  returnTo: z.string().max(512).optional(),
});

const callbackQuerySchema = z.object({
  code: z.string().min(10).optional(),
  state: z.string().min(10).optional(),
  error: z.string().max(200).optional(),
});

@Controller("auth")
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly sessions: SessionService,
    private readonly audit: AuditService,
  ) {}

  @Public()
  @RateLimit({ limit: 15, windowMs: 60_000 })
  @Get("google/start")
  async googleStart(
    @Query(new ZodPipe(startQuerySchema)) query: z.infer<typeof startQuerySchema>,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    const result = await this.auth.beginGoogle(query.returnTo, response);
    response.redirect(result.url);
  }

  @Public()
  @RateLimit({ limit: 15, windowMs: 60_000 })
  @Get("google/callback")
  async googleCallback(
    @Query(new ZodPipe(callbackQuerySchema)) query: z.infer<typeof callbackQuerySchema>,
    @Req() request: RequestWithContext,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    const errorUrl = `${env.APP_URL}/en/auth/error?reason=oauth_failed`;
    if (query.error || !query.code || !query.state) {
      response.clearCookie(OAUTH_COOKIE, clearCookieOptions());
      response.redirect(errorUrl);
      return;
    }

    try {
      const transactionId = request.cookies?.[OAUTH_COOKIE] as string | undefined;
      const result = await this.auth.completeGoogle({
        code: query.code,
        state: query.state,
        transactionId,
        request,
        response,
      });
      const absoluteReturn = /^https?:\/\//.test(result.redirectTo ?? "");
      const destination =
        result.onboardingCompleted || absoluteReturn
          ? result.redirectTo || `/${result.locale}/dashboard`
          : `/${result.locale}/onboarding`;
      response.redirect(absoluteReturn ? destination : `${env.APP_URL}${destination}`);
    } catch {
      response.clearCookie(OAUTH_COOKIE, clearCookieOptions());
      response.redirect(errorUrl);
    }
  }

  @Public()
  @RateLimit({ limit: 10, windowMs: 60_000 })
  @Post("dev/sign-in")
  async devSignIn(
    @Body(new ZodPipe(devSignInSchema)) body: z.infer<typeof devSignInSchema>,
    @Req() request: RequestWithContext,
    @Res({ passthrough: true }) response: Response,
  ): Promise<{ userId: string; onboardingCompleted: boolean; locale: string }> {
    const result = await this.auth.devSignIn(body, request, response);
    return {
      userId: result.userId,
      onboardingCompleted: result.onboardingCompleted,
      locale: result.locale,
    };
  }

  @Get("me")
  me(@CurrentUser() user: SessionUser): SessionUser {
    return user;
  }

  @Get("sessions")
  async listSessions(@CurrentUser() user: SessionUser) {
    return { sessions: await this.sessions.list(user.id, user.sessionId) };
  }

  @Delete("sessions/:id")
  async revokeSession(
    @CurrentUser() user: SessionUser,
    @Param("id") id: string,
    @Req() request: RequestWithContext,
  ): Promise<{ revoked: true }> {
    await this.sessions.revoke(user.id, id);
    void this.audit
      .record(
        { actorId: user.id, action: "auth.session_revoked", targetType: "session", targetId: id },
        request,
      )
      .catch(() => undefined);
    return { revoked: true };
  }

  @Post("logout")
  async logout(
    @CurrentUser() user: SessionUser,
    @Req() request: RequestWithContext,
    @Res({ passthrough: true }) response: Response,
  ): Promise<{ ok: true }> {
    await this.auth.logout(user.id, user.sessionId, response, request);
    return { ok: true };
  }

  @Post("logout-all")
  async logoutAll(
    @CurrentUser() user: SessionUser,
    @Req() request: RequestWithContext,
    @Res({ passthrough: true }) response: Response,
  ): Promise<{ ok: true }> {
    await this.sessions.revokeAll(user.id);
    this.sessions.clearCookie(response);
    void this.audit
      .record(
        { actorId: user.id, action: "auth.logout_all", targetType: "auth", targetId: user.id },
        request,
      )
      .catch(() => undefined);
    return { ok: true };
  }
}
