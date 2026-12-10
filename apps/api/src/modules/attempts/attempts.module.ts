import { Module } from "@nestjs/common";
import { FeatureFlagsService } from "../../common/feature-flags.service";
import { AttemptsController } from "./attempts.controller";
import { AttemptsService } from "./attempts.service";

@Module({
  controllers: [AttemptsController],
  providers: [AttemptsService, FeatureFlagsService],
})
export class AttemptsModule {}
