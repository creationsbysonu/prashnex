import { Module } from "@nestjs/common";
import { FeatureFlagsService } from "../../common/feature-flags.service";
import { LearningController } from "./learning.controller";
import { LearningService } from "./learning.service";

@Module({
  controllers: [LearningController],
  providers: [LearningService, FeatureFlagsService],
})
export class LearningModule {}
