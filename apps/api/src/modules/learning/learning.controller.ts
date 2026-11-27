import { Controller, Get } from "@nestjs/common";
import { CurrentUser } from "../../common/decorators";
import type { SessionUser } from "../../common/request-types";
import { LearningService } from "./learning.service";

@Controller("learning")
export class LearningController {
  constructor(private readonly learning: LearningService) {}

  @Get("dashboard")
  dashboard(@CurrentUser() user: SessionUser) {
    return this.learning.dashboard(user);
  }
}
