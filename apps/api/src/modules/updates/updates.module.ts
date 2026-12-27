import { Module } from "@nestjs/common";
import { DailyQuestionsModule } from "../daily/daily.module";
import { UpdatesController } from "./updates.controller";
import { UpdatesService } from "./updates.service";

@Module({
  imports: [DailyQuestionsModule],
  controllers: [UpdatesController],
  providers: [UpdatesService],
})
export class UpdatesModule {}
