import { Body, Controller, Delete, Get, Patch, Post, Req } from "@nestjs/common";
import { z } from "zod";
import { onboardingSchema, updatePreferencesSchema } from "@prashnex/types";
import { CurrentUser, RateLimit } from "../../common/decorators";
import type { RequestWithContext, SessionUser } from "../../common/request-types";
import { ZodPipe } from "../../common/zod.pipe";
import { UsersService } from "./users.service";

const weeklyGoalSchema = z.object({ weeklyGoalMinutes: z.number().int().min(30).max(2400) });

@Controller("users")
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get("me")
  me(@CurrentUser() user: SessionUser) {
    return this.users.getMe(user.id);
  }

  @Post("me/onboarding")
  @RateLimit({ limit: 10, windowMs: 60_000, scope: "user" })
  onboarding(
    @CurrentUser() user: SessionUser,
    @Body(new ZodPipe(onboardingSchema)) body: z.infer<typeof onboardingSchema>,
    @Req() request: RequestWithContext,
  ) {
    return this.users.completeOnboarding(user, body, request);
  }

  @Patch("me/preferences")
  preferences(
    @CurrentUser() user: SessionUser,
    @Body(new ZodPipe(updatePreferencesSchema)) body: z.infer<typeof updatePreferencesSchema>,
  ) {
    return this.users.updatePreferences(user, body);
  }

  @Patch("me/goal")
  goal(
    @CurrentUser() user: SessionUser,
    @Body(new ZodPipe(weeklyGoalSchema)) body: z.infer<typeof weeklyGoalSchema>,
  ) {
    return this.users.updateWeeklyGoal(user, body.weeklyGoalMinutes);
  }

  @Delete("me")
  async remove(@CurrentUser() user: SessionUser, @Req() request: RequestWithContext) {
    await this.users.softDelete(user, request);
    return { ok: true };
  }
}
