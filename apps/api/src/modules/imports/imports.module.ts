import { Module } from "@nestjs/common";
import { AuditService } from "../../common/audit.service";
import { ImportsController } from "./imports.controller";
import { ImportsService } from "./imports.service";

@Module({
  controllers: [ImportsController],
  providers: [ImportsService, AuditService],
})
export class ImportsModule {}
