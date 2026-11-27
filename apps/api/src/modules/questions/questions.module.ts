import { Module } from "@nestjs/common";
import { AuditService } from "../../common/audit.service";
import { QuestionsController } from "./questions.controller";
import { QuestionsService } from "./questions.service";

@Module({
  controllers: [QuestionsController],
  providers: [QuestionsService, AuditService],
  exports: [QuestionsService],
})
export class QuestionsModule {}
