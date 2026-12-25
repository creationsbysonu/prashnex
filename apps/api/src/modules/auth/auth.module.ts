import { Module } from "@nestjs/common";
import { AuditService } from "../../common/audit.service";
import { AuthController } from "./auth.controller";
import { AuthService } from "./auth.service";
import { GoogleOidcService } from "./google-oidc.service";
import { SessionService } from "./session.service";

@Module({
  controllers: [AuthController],
  providers: [AuthService, GoogleOidcService, SessionService, AuditService],
  exports: [SessionService],
})
export class AuthModule {}
