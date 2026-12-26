import { Module } from "@nestjs/common";
import { AuditService } from "../../common/audit.service";
import { AdminNoticesController, NoticesController } from "./notices.controller";
import { NoticesService } from "./notices.service";

@Module({
  controllers: [NoticesController, AdminNoticesController],
  providers: [NoticesService, AuditService],
})
export class NoticesModule {}
