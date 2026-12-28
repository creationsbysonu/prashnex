import { Module } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { PrismaModule } from "./infra/prisma.module";
import { StorageModule } from "./infra/storage.module";
import { AuthModule } from "./modules/auth/auth.module";
import { UsersModule } from "./modules/users/users.module";
import { CatalogModule } from "./modules/catalog/catalog.module";
import { QuestionsModule } from "./modules/questions/questions.module";
import { AttemptsModule } from "./modules/attempts/attempts.module";
import { LearningModule } from "./modules/learning/learning.module";
import { AdminModule } from "./modules/admin/admin.module";
import { HealthModule } from "./modules/health/health.module";
import { VocabModule } from "./modules/vocab/vocab.module";
import { LibraryModule } from "./modules/library/library.module";
import { ImportsModule } from "./modules/imports/imports.module";
import { NoticesModule } from "./modules/notices/notices.module";
import { ExamNotesModule } from "./modules/exam-notes/exam-notes.module";
import { NotificationsModule } from "./modules/notifications/notifications.module";
import { ForumModule } from "./modules/forum/forum.module";
import { DailyQuestionsModule } from "./modules/daily/daily.module";
import { UpdatesModule } from "./modules/updates/updates.module";
import { DonationsModule } from "./modules/donations/donations.module";
import { AuditService } from "./common/audit.service";
import {
  OriginGuard,
  PermissionGuard,
  RateLimitGuard,
  SessionGuard,
} from "./common/guards";

@Module({
  imports: [
    PrismaModule,
    StorageModule,
    AuthModule,
    UsersModule,
    CatalogModule,
    QuestionsModule,
    AttemptsModule,
    LearningModule,
    AdminModule,
    HealthModule,
    VocabModule,
    LibraryModule,
    ImportsModule,
    NoticesModule,
    ExamNotesModule,
    NotificationsModule,
    ForumModule,
    DailyQuestionsModule,
    UpdatesModule,
    DonationsModule,
  ],
  providers: [
    AuditService,
    { provide: APP_GUARD, useClass: SessionGuard },
    { provide: APP_GUARD, useClass: OriginGuard },
    { provide: APP_GUARD, useClass: PermissionGuard },
    { provide: APP_GUARD, useClass: RateLimitGuard },
  ],
})
export class AppModule {}
