import { Module } from "@nestjs/common";
import { AuditService } from "../../common/audit.service";
import { UsersController } from "./users.controller";
import { UsersService } from "./users.service";
import { SupportController } from "./support.controller";

@Module({
  controllers: [UsersController, SupportController],
  providers: [UsersService, AuditService],
  exports: [UsersService],
})
export class UsersModule {}
