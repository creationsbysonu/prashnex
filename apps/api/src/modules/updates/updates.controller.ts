import {
  Body,
  Controller,
  Get,
  Headers,
  Post,
  Query,
  Res,
  ServiceUnavailableException,
  UnauthorizedException,
} from "@nestjs/common";
import { timingSafeEqual } from "node:crypto";
import type { Response } from "express";
import { z } from "zod";
import { Public, RateLimit } from "../../common/decorators";
import { env } from "../../config/env";
import { ZodPipe } from "../../common/zod.pipe";
import { UpdatesService } from "./updates.service";

const subscribeSchema = z.object({
  email: z.string().trim().email().max(254),
  examSlug: z.string().trim().min(1).max(64),
  locale: z.enum(["en", "ne"]).default("en"),
});

const unsubscribeQuerySchema = z.object({
  id: z.string().uuid(),
  token: z.string().trim().min(10).max(100),
});

@Controller("updates")
export class UpdatesController {
  constructor(private readonly updates: UpdatesService) {}

  @Public()
  @Post("subscribe")
  @RateLimit({ limit: 10, windowMs: 10 * 60_000 })
  subscribe(@Body(new ZodPipe(subscribeSchema)) body: z.infer<typeof subscribeSchema>) {
    return this.updates.subscribe(body);
  }

  @Public()
  @Get("unsubscribe")
  async unsubscribe(
    @Query(new ZodPipe(unsubscribeQuerySchema)) query: z.infer<typeof unsubscribeQuerySchema>,
    @Res() response: Response,
  ) {
    const ok = await this.updates.unsubscribe(query.id, query.token);
    response
      .status(ok ? 200 : 400)
      .type("html")
      .send(
        `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${ok ? "Unsubscribed" : "Invalid link"} · Prashnex</title></head><body style="margin:0;background:#f4f1e8;font-family:Arial,Helvetica,sans-serif;color:#1b211d;"><main style="max-width:520px;margin:0 auto;padding:48px 24px;"><p style="font-size:12px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:#416453;">Prashnex</p><h1 style="font-size:26px;line-height:1.3;">${
          ok ? "You are unsubscribed." : "This link is not valid."
        }</h1><p style="font-size:14px;line-height:1.7;color:#4b544e;">${
          ok
            ? "You will not get daily question emails or website update emails from Prashnex anymore."
            : "The unsubscribe link is missing or already invalid. Email worksbysonu@gmail.com if you need help."
        }</p></main></body></html>`,
      );
  }

  @Public()
  @Get("send-daily")
  async sendDaily(@Headers("authorization") authorization: string | undefined) {
    if (!env.CRON_SECRET) {
      throw new ServiceUnavailableException("CRON_SECRET is not configured.");
    }
    const expected = `Bearer ${env.CRON_SECRET}`;
    const provided = authorization ?? "";
    const a = Buffer.from(expected);
    const b = Buffer.from(provided);
    if (a.length !== b.length || !timingSafeEqual(a, b)) {
      throw new UnauthorizedException("Invalid cron token.");
    }
    return this.updates.sendDailyEmails();
  }
}
