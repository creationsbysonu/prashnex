import { Body, Controller, Get, Post, Query, Req } from "@nestjs/common";
import { z } from "zod";
import { CurrentUser, Public, RateLimit } from "../../common/decorators";
import type { RequestWithContext, SessionUser } from "../../common/request-types";
import { ZodPipe } from "../../common/zod.pipe";
import { DailyQuestionsService } from "./daily.service";

const questionsQuerySchema = z.object({
  exam: z.string().trim().min(1).max(64).optional(),
  locale: z.enum(["en", "ne"]).default("en"),
});

const saveResponseSchema = z.object({
  questionId: z.string().uuid(),
  selectedOptionId: z.string().uuid(),
});

@Controller("daily")
export class DailyQuestionsController {
  constructor(private readonly daily: DailyQuestionsService) {}

  @Public()
  @Get("exams")
  listExams(@Req() request: RequestWithContext) {
    return this.daily.listExams(request.user);
  }

  @Public()
  @Get("questions")
  questions(
    @Req() request: RequestWithContext,
    @Query(new ZodPipe(questionsQuerySchema)) query: z.infer<typeof questionsQuerySchema>,
  ) {
    return this.daily.getDailyQuestions({
      examSlug: query.exam,
      locale: query.locale,
      viewer: request.user,
    });
  }

  @Post("responses")
  @RateLimit({ limit: 60, windowMs: 60_000, scope: "user" })
  saveResponse(
    @CurrentUser() user: SessionUser,
    @Body(new ZodPipe(saveResponseSchema)) body: z.infer<typeof saveResponseSchema>,
  ) {
    return this.daily.saveResponse(user, body);
  }
}
