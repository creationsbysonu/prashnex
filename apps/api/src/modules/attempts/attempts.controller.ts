import { Body, Controller, Get, Param, Post, Put, Req } from "@nestjs/common";
import { z } from "zod";
import {
  answerSubmissionSchema,
  attemptEventSchema,
  openSelfScoreSchema,
  startAttemptSchema,
  submitAttemptSchema,
} from "@prashnex/types";
import { CurrentUser, RateLimit } from "../../common/decorators";
import type { RequestWithContext, SessionUser } from "../../common/request-types";
import { ZodPipe } from "../../common/zod.pipe";
import { AttemptsService } from "./attempts.service";

@Controller("attempts")
export class AttemptsController {
  constructor(private readonly attempts: AttemptsService) {}

  @Post()
  @RateLimit({ limit: 20, windowMs: 60_000, scope: "user" })
  start(
    @CurrentUser() user: SessionUser,
    @Body(new ZodPipe(startAttemptSchema)) body: z.infer<typeof startAttemptSchema>,
  ) {
    return this.attempts.start(user, body);
  }

  @Get()
  history(@CurrentUser() user: SessionUser) {
    return this.attempts.history(user);
  }

  @Post("daily")
  @RateLimit({ limit: 10, windowMs: 60_000, scope: "user" })
  daily(@CurrentUser() user: SessionUser) {
    return this.attempts.startDaily(user);
  }

  @Get(":id")
  get(@CurrentUser() user: SessionUser, @Param("id") id: string) {
    return this.attempts.getAttempt(user, id);
  }

  @Put(":id/answers/:attemptQuestionId")
  @RateLimit({ limit: 240, windowMs: 60_000, scope: "user" })
  answer(
    @CurrentUser() user: SessionUser,
    @Param("id") id: string,
    @Param("attemptQuestionId") attemptQuestionId: string,
    @Body(new ZodPipe(answerSubmissionSchema)) body: z.infer<typeof answerSubmissionSchema>,
  ) {
    return this.attempts.saveAnswer(user, id, attemptQuestionId, body);
  }

  @Put(":id/open-responses/:attemptQuestionId/score")
  @RateLimit({ limit: 120, windowMs: 60_000, scope: "user" })
  openScore(
    @CurrentUser() user: SessionUser,
    @Param("id") id: string,
    @Param("attemptQuestionId") attemptQuestionId: string,
    @Body(new ZodPipe(openSelfScoreSchema)) body: z.infer<typeof openSelfScoreSchema>,
  ) {
    return this.attempts.saveOpenSelfScore(user, id, attemptQuestionId, body);
  }

  @Post(":id/events")
  @RateLimit({ limit: 60, windowMs: 60_000, scope: "user" })
  event(
    @CurrentUser() user: SessionUser,
    @Param("id") id: string,
    @Body(new ZodPipe(attemptEventSchema)) body: z.infer<typeof attemptEventSchema>,
    @Req() _request: RequestWithContext,
  ) {
    return this.attempts.recordEvent(user, id, body);
  }

  @Post(":id/submit")
  @RateLimit({ limit: 10, windowMs: 60_000, scope: "user" })
  submit(
    @CurrentUser() user: SessionUser,
    @Param("id") id: string,
    @Body(new ZodPipe(submitAttemptSchema)) body: z.infer<typeof submitAttemptSchema>,
  ) {
    return this.attempts.submit(user, id, body);
  }

  @Get(":id/result")
  result(@CurrentUser() user: SessionUser, @Param("id") id: string) {
    return this.attempts.getResult(user, id);
  }
}
