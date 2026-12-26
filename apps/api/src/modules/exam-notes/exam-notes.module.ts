import { Module } from "@nestjs/common";
import { AuditService } from "../../common/audit.service";
import { AdminExamNotesController } from "./exam-notes.controller";
import { ExamNotesService } from "./exam-notes.service";

@Module({
  controllers: [AdminExamNotesController],
  providers: [ExamNotesService, AuditService],
})
export class ExamNotesModule {}
