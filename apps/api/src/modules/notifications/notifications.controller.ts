import { Body, Controller, Get, Post } from "@nestjs/common";
import { z } from "zod";
import { CurrentUser, RateLimit } from "../../common/decorators";
import type { SessionUser } from "../../common/request-types";
import { ZodPipe } from "../../common/zod.pipe";
import { NotificationsService } from "./notifications.service";

const markReadSchema = z.object({
  keys: z.array(z.string().trim().min(1).max(120)).max(200),
});

@Controller("notifications")
export class NotificationsController {
  constructor(private readonly notifications: NotificationsService) {}

  @Get()
  feed(@CurrentUser() user: SessionUser) {
    return this.notifications.feed(user);
  }

  @Post("read")
  @RateLimit({ limit: 60, windowMs: 60_000, scope: "user" })
  markRead(
    @CurrentUser() user: SessionUser,
    @Body(new ZodPipe(markReadSchema)) body: z.infer<typeof markReadSchema>,
  ) {
    return this.notifications.markRead(user.id, body.keys);
  }

  @Post("read-all")
  @RateLimit({ limit: 30, windowMs: 60_000, scope: "user" })
  markAllRead(@CurrentUser() user: SessionUser) {
    return this.notifications.markAllRead(user);
  }
}
