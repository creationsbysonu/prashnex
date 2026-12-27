import { Module } from "@nestjs/common";
import { DailyQuestionsController } from "./daily.controller";
import { DailyQuestionsService } from "./daily.service";

@Module({
  controllers: [DailyQuestionsController],
  providers: [DailyQuestionsService],
  exports: [DailyQuestionsService],
})
export class DailyQuestionsModule {}
