import { BadRequestException, Injectable } from "@nestjs/common";
import type { Locale, OnboardingInput, UpdatePreferencesInput, Role } from "@prashnex/types";
import { PrismaService } from "../../infra/prisma.service";
import { AuditService } from "../../common/audit.service";
import type { RequestWithContext, SessionUser } from "../../common/request-types";

function mondayUtc(date: Date): Date {
  const copy = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = copy.getUTCDay();
  copy.setUTCDate(copy.getUTCDate() - ((day + 6) % 7));
  return copy;
}

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async getMe(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        profile: true,
        preference: true,
        roles: { include: { role: true } },
        exams: {
          include: {
            exam: { select: { id: true, slug: true, name: true, nameNe: true } },
          },
          orderBy: { isPrimary: "desc" },
        },
        studyGoals: { orderBy: { weekStart: "desc" }, take: 1 },
      },
    });
    if (!user) throw new BadRequestException("Account not found.");

    return {
      id: user.id,
      email: user.email,
      emailVerified: user.emailVerified,
      status: user.status,
      displayName: user.profile?.displayName ?? "",
      avatarUrl: user.profile?.avatarUrl ?? null,
      roles: user.roles.map((entry) => entry.role.name as Role),
      locale: (user.preference?.locale ?? "en") as Locale,
      theme: (user.preference?.theme ?? "SYSTEM").toLowerCase(),
      reduceMotion: user.preference?.reduceMotion ?? false,
      analyticsConsent: user.preference?.analyticsConsent ?? false,
      weeklyGoalMinutes: user.preference?.weeklyGoalMinutes ?? 300,
      timezone: user.preference?.timezone ?? "Asia/Kathmandu",
      onboardingCompleted: Boolean(user.profile?.onboardingCompletedAt),
      confidence: user.profile?.confidence ?? null,
      exams: user.exams.map((entry) => ({
        slug: entry.exam.slug,
        name: entry.exam.name,
        nameNe: entry.exam.nameNe,
        isPrimary: entry.isPrimary,
        targetExamDate: entry.targetExamDate?.toISOString().slice(0, 10) ?? null,
      })),
      currentGoal: user.studyGoals[0]
        ? {
            weekStart: user.studyGoals[0].weekStart.toISOString().slice(0, 10),
            targetMinutes: user.studyGoals[0].targetMinutes,
          }
        : null,
    };
  }

  async completeOnboarding(
    user: SessionUser,
    input: OnboardingInput,
    request: RequestWithContext,
  ) {
    const exams = await this.prisma.exam.findMany({
      where: { slug: { in: input.examSlugs }, isActive: true },
      select: { id: true, slug: true },
    });
    if (exams.length !== input.examSlugs.length) {
      throw new BadRequestException("One or more selected exams are not available.");
    }

    const targetDate = input.targetExamDate ? new Date(`${input.targetExamDate}T00:00:00Z`) : null;
    const weekStart = mondayUtc(new Date());

    await this.prisma.$transaction(async (tx) => {
      await tx.userProfile.upsert({
        where: { userId: user.id },
        update: {
          displayName: input.displayName,
          confidence: input.confidence ?? null,
          onboardingCompletedAt: new Date(),
        },
        create: {
          userId: user.id,
          displayName: input.displayName,
          confidence: input.confidence ?? null,
          onboardingCompletedAt: new Date(),
        },
      });

      await tx.userPreference.upsert({
        where: { userId: user.id },
        update: {
          locale: input.locale,
          ...(input.weeklyGoalMinutes ? { weeklyGoalMinutes: input.weeklyGoalMinutes } : {}),
        },
        create: {
          userId: user.id,
          locale: input.locale,
          weeklyGoalMinutes: input.weeklyGoalMinutes ?? 300,
        },
      });

      await tx.userExam.deleteMany({
        where: { userId: user.id, examId: { notIn: exams.map((exam) => exam.id) } },
      });

      for (const [index, exam] of exams.entries()) {
        await tx.userExam.upsert({
          where: { userId_examId: { userId: user.id, examId: exam.id } },
          update: {
            isPrimary: index === 0,
            targetExamDate: index === 0 ? targetDate : null,
          },
          create: {
            userId: user.id,
            examId: exam.id,
            isPrimary: index === 0,
            targetExamDate: index === 0 ? targetDate : null,
          },
        });
      }

      await tx.studyGoal.upsert({
        where: { userId_weekStart: { userId: user.id, weekStart } },
        update: { targetMinutes: input.weeklyGoalMinutes ?? 300 },
        create: {
          userId: user.id,
          weekStart,
          targetMinutes: input.weeklyGoalMinutes ?? 300,
        },
      });

      await tx.activityEvent.create({
        data: {
          userId: user.id,
          name: "onboarding_completed",
          locale: input.locale,
          consentBasis: "legitimate_interest",
          properties: { exams: input.examSlugs, diagnostic: input.startDiagnostic },
        },
      });
    });

    await this.audit.record(
      {
        actorId: user.id,
        actorRole: user.roles[0] ?? "LEARNER",
        action: "user.onboarding_completed",
        targetType: "User",
        targetId: user.id,
        after: { locale: input.locale, exams: input.examSlugs },
      },
      request,
    );

    return this.getMe(user.id);
  }

  async updatePreferences(user: SessionUser, input: UpdatePreferencesInput) {
    await this.prisma.userPreference.upsert({
      where: { userId: user.id },
      update: {
        ...(input.locale ? { locale: input.locale } : {}),
        ...(input.theme ? { theme: input.theme.toUpperCase() as "SYSTEM" | "LIGHT" | "DARK" } : {}),
        ...(input.reduceMotion !== undefined ? { reduceMotion: input.reduceMotion } : {}),
        ...(input.studyReminders !== undefined ? { studyReminders: input.studyReminders } : {}),
        ...(input.analyticsConsent !== undefined
          ? { analyticsConsent: input.analyticsConsent }
          : {}),
      },
      create: {
        userId: user.id,
        locale: input.locale ?? "en",
        theme: (input.theme?.toUpperCase() ?? "SYSTEM") as "SYSTEM" | "LIGHT" | "DARK",
        reduceMotion: input.reduceMotion ?? false,
        analyticsConsent: input.analyticsConsent ?? false,
      },
    });
    return this.getMe(user.id);
  }

  async updateWeeklyGoal(user: SessionUser, weeklyGoalMinutes: number) {
    const weekStart = mondayUtc(new Date());
    await this.prisma.$transaction([
      this.prisma.userPreference.upsert({
        where: { userId: user.id },
        update: { weeklyGoalMinutes },
        create: { userId: user.id, weeklyGoalMinutes },
      }),
      this.prisma.studyGoal.upsert({
        where: { userId_weekStart: { userId: user.id, weekStart } },
        update: { targetMinutes: weeklyGoalMinutes },
        create: { userId: user.id, weekStart, targetMinutes: weeklyGoalMinutes },
      }),
    ]);
    return this.getMe(user.id);
  }

  async softDelete(user: SessionUser, request: RequestWithContext): Promise<void> {
    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: user.id },
        data: {
          status: "DELETED",
          deletedAt: new Date(),
          email: `deleted-${user.id}@invalid.local`,
          emailNormalized: `deleted-${user.id}@invalid.local`,
        },
      }),
      this.prisma.session.updateMany({
        where: { userId: user.id, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
      this.prisma.userProfile.updateMany({
        where: { userId: user.id },
        data: { displayName: "Deleted learner", avatarUrl: null },
      }),
    ]);
    await this.audit.record(
      {
        actorId: user.id,
        action: "user.deleted",
        targetType: "User",
        targetId: user.id,
      },
      request,
    );
  }
}
