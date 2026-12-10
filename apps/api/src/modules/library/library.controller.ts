import { Body, Controller, Delete, Get, Param, Put } from "@nestjs/common";
import { z } from "zod";
import { personalNoteSchema } from "@prashnex/types";
import { CurrentUser, RateLimit } from "../../common/decorators";
import type { SessionUser } from "../../common/request-types";
import { ZodPipe } from "../../common/zod.pipe";
import { LibraryService } from "./library.service";

@Controller("library")
export class LibraryController {
  constructor(private readonly library: LibraryService) {}

  @Get("saved")
  saved(@CurrentUser() user: SessionUser) {
    return this.library.listSaved(user);
  }

  @Put("questions/:questionId/bookmark")
  @RateLimit({ limit: 120, windowMs: 60_000, scope: "user" })
  bookmark(@CurrentUser() user: SessionUser, @Param("questionId") questionId: string) {
    return this.library.addBookmark(user, questionId);
  }

  @Delete("questions/:questionId/bookmark")
  @RateLimit({ limit: 120, windowMs: 60_000, scope: "user" })
  removeBookmark(@CurrentUser() user: SessionUser, @Param("questionId") questionId: string) {
    return this.library.removeBookmark(user, questionId);
  }

  @Put("questions/:questionId/note")
  @RateLimit({ limit: 60, windowMs: 60_000, scope: "user" })
  note(
    @CurrentUser() user: SessionUser,
    @Param("questionId") questionId: string,
    @Body(new ZodPipe(personalNoteSchema)) body: z.infer<typeof personalNoteSchema>,
  ) {
    return this.library.saveNote(user, questionId, body.body);
  }

  @Delete("questions/:questionId/note")
  @RateLimit({ limit: 60, windowMs: 60_000, scope: "user" })
  removeNote(@CurrentUser() user: SessionUser, @Param("questionId") questionId: string) {
    return this.library.removeNote(user, questionId);
  }
}
