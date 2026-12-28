import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  Param,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { z } from "zod";
import { CurrentUser, RateLimit } from "../../common/decorators";
import type { SessionUser } from "../../common/request-types";
import { ZodPipe } from "../../common/zod.pipe";
import {
  FORUM_IMAGE_MAX_BYTES,
  ForumService,
  type UploadedForumImage,
} from "./forum.service";

const listThreadsQuery = z.object({
  exam: z.string().trim().min(1).max(64),
  page: z.coerce.number().int().min(1).max(500).default(1),
});

const createThreadSchema = z.object({
  examSlug: z.string().trim().min(1).max(64),
  title: z.string().trim().min(5).max(140),
  body: z.string().trim().min(10).max(4000),
});

const createReplySchema = z.object({
  body: z.string().trim().min(2).max(2000),
});

const solvedSchema = z.object({
  solved: z.boolean(),
});

const replyReactionSchema = z.object({
  reaction: z.enum(["LIKE", "DISLIKE"]).nullable(),
});

@Controller("forum")
export class ForumController {
  constructor(private readonly forum: ForumService) {}

  @Get("exams")
  listExams(@CurrentUser() user: SessionUser) {
    return this.forum.listExams(user);
  }

  @Get("threads")
  @Header("Cache-Control", "private, no-store")
  listThreads(@Query(new ZodPipe(listThreadsQuery)) query: z.infer<typeof listThreadsQuery>) {
    return this.forum.listThreads(query.exam, query.page);
  }

  @Get("my-threads")
  listMyThreads(@CurrentUser() user: SessionUser) {
    return this.forum.listMyThreads(user);
  }

  @Get("threads/:id")
  getThread(@CurrentUser() user: SessionUser, @Param("id") id: string) {
    return this.forum.getThread(id, user);
  }

  @Post("threads")
  @RateLimit({ limit: 5, windowMs: 10 * 60_000, scope: "user" })
  @UseInterceptors(
    FileInterceptor("image", {
      limits: { fileSize: FORUM_IMAGE_MAX_BYTES, files: 1, fields: 10 },
    }),
  )
  createThread(
    @CurrentUser() user: SessionUser,
    @Body(new ZodPipe(createThreadSchema)) body: z.infer<typeof createThreadSchema>,
    @UploadedFile() file: UploadedForumImage | undefined,
  ) {
    return this.forum.createThread(user, body, file);
  }

  @Post("threads/:id/replies")
  @RateLimit({ limit: 20, windowMs: 10 * 60_000, scope: "user" })
  @UseInterceptors(
    FileInterceptor("image", {
      limits: { fileSize: FORUM_IMAGE_MAX_BYTES, files: 1, fields: 10 },
    }),
  )
  createReply(
    @CurrentUser() user: SessionUser,
    @Param("id") id: string,
    @Body(new ZodPipe(createReplySchema)) body: z.infer<typeof createReplySchema>,
    @UploadedFile() file: UploadedForumImage | undefined,
  ) {
    return this.forum.createReply(user, id, body, file);
  }

  @Patch("threads/:id/solved")
  @RateLimit({ limit: 30, windowMs: 60_000, scope: "user" })
  setSolved(
    @CurrentUser() user: SessionUser,
    @Param("id") id: string,
    @Body(new ZodPipe(solvedSchema)) body: z.infer<typeof solvedSchema>,
  ) {
    return this.forum.setSolved(user, id, body.solved);
  }

  @Delete("threads/:id")
  @RateLimit({ limit: 10, windowMs: 10 * 60_000, scope: "user" })
  deleteThread(@CurrentUser() user: SessionUser, @Param("id") id: string) {
    return this.forum.deleteThread(user, id);
  }

  @Patch("replies/:id/reaction")
  @RateLimit({ limit: 60, windowMs: 60_000, scope: "user" })
  setReplyReaction(
    @CurrentUser() user: SessionUser,
    @Param("id") id: string,
    @Body(new ZodPipe(replyReactionSchema)) body: z.infer<typeof replyReactionSchema>,
  ) {
    return this.forum.setReplyReaction(user, id, body.reaction);
  }

  @Delete("replies/:id")
  @RateLimit({ limit: 30, windowMs: 10 * 60_000, scope: "user" })
  deleteReply(@CurrentUser() user: SessionUser, @Param("id") id: string) {
    return this.forum.deleteReply(user, id);
  }
}
