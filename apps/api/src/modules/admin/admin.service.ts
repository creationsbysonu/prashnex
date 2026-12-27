import { ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import type { Prisma } from "@prisma/client";
import { maskEmail } from "../../common/privacy";
import { AuditService } from "../../common/audit.service";
import { PrismaService } from "../../infra/prisma.service";
import type { RequestWithContext, SessionUser } from "../../common/request-types";

@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async overview() {
    const since24h = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const since7d = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const [
      users,
      newUsers7d,
      attempts,
      attempts7d,
      questions,
      openReports,
      pendingReview,
      recentErrors,
      activeUsers,
      disabledUsers,
      publishedNotices,
    ] = await Promise.all([
      this.prisma.user.count({ where: { status: "ACTIVE", deletedAt: null } }),
      this.prisma.user.count({ where: { createdAt: { gte: since7d }, deletedAt: null } }),
      this.prisma.testAttempt.count({ where: { status: "SUBMITTED" } }),
      this.prisma.testAttempt.count({ where: { status: "SUBMITTED", submittedAt: { gte: since7d } } }),
      this.prisma.question.groupBy({ by: ["status"], _count: { _all: true } }),
      this.prisma.questionReport.count({ where: { status: "OPEN" } }),
      this.prisma.question.count({ where: { status: "IN_REVIEW" } }),
      this.prisma.supportRequest.count({ where: { status: "OPEN" } }),
      this.prisma.activityEvent.groupBy({
        by: ["userId"],
        where: { occurredAt: { gte: since24h }, userId: { not: null } },
      }),
      this.prisma.user.count({ where: { status: "DISABLED", deletedAt: null } }),
      this.prisma.notice.count({ where: { status: "PUBLISHED" } }),
    ]);

    return {
      users,
      newUsers7d,
      disabledUsers,
      activeUsers24h: activeUsers.length,
      completedAttempts: attempts,
      attempts7d,
      publishedNotices,
      questionsByStatus: Object.fromEntries(
        questions.map((row) => [row.status, row._count._all]),
      ),
      openReports,
      pendingReview,
      openSupportRequests: recentErrors,
      generatedAt: new Date().toISOString(),
    };
  }

  async updateUserStatus(
    actor: SessionUser,
    userId: string,
    status: "ACTIVE" | "DISABLED",
    request: RequestWithContext,
  ) {
    if (actor.id === userId && status === "DISABLED") {
      throw new ForbiddenException("You cannot block your own account.");
    }
    const existing = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, status: true, deletedAt: true },
    });
    if (!existing || existing.deletedAt) throw new NotFoundException("User not found.");

    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: { status },
      select: { id: true, status: true },
    });
    if (status === "DISABLED") {
      await this.prisma.session.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }

    await this.audit.record(
      {
        actorId: actor.id,
        actorRole: actor.roles[0] ?? "ADMIN",
        action: status === "DISABLED" ? "user.blocked" : "user.unblocked",
        targetType: "User",
        targetId: userId,
        before: { status: existing.status },
        after: { status: updated.status },
      },
      request,
    );

    return updated;
  }

  async users(query: { search?: string; status?: "ACTIVE" | "DISABLED"; cursor?: string; limit: number }) {
    const where = {
      ...(query.status ? { status: query.status } : {}),
      ...(query.search
        ? {
            OR: [
              { emailNormalized: { contains: query.search.toLowerCase() } },
              { profile: { displayName: { contains: query.search, mode: "insensitive" } } },
            ],
          }
        : {}),
    } satisfies Prisma.UserWhereInput;

    const [users, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        orderBy: [{ createdAt: "desc" }, { id: "asc" }],
        take: query.limit + 1,
        ...(query.cursor ? { cursor: { id: query.cursor }, skip: 1 } : {}),
        include: {
          profile: { select: { displayName: true, onboardingCompletedAt: true } },
          roles: { include: { role: true } },
          _count: { select: { attempts: true, authoredQuestions: true } },
        },
      }),
      this.prisma.user.count({ where }),
    ]);

    const hasMore = users.length > query.limit;
    const page = hasMore ? users.slice(0, query.limit) : users;

    return {
      users: page.map((user) => ({
        id: user.id,
        email: maskEmail(user.email),
        displayName: user.profile?.displayName ?? null,
        status: user.status,
        roles: user.roles.map((entry) => entry.role.name),
        onboarded: Boolean(user.profile?.onboardingCompletedAt),
        attempts: user._count.attempts,
        authoredQuestions: user._count.authoredQuestions,
        createdAt: user.createdAt,
        lastLoginAt: user.lastLoginAt,
      })),
      total,
      nextCursor: hasMore ? (page[page.length - 1]?.id ?? null) : null,
    };
  }

  async flags() {
    const flags = await this.prisma.featureFlag.findMany({ orderBy: { key: "asc" } });
    return { flags };
  }

  async updateFlag(
    actor: SessionUser,
    key: string,
    input: { enabled?: boolean; rolloutPercentage?: number },
    request: RequestWithContext,
  ) {
    const before = await this.prisma.featureFlag.findUniqueOrThrow({ where: { key } });
    const after = await this.prisma.featureFlag.update({
      where: { key },
      data: {
        ...(input.enabled !== undefined ? { enabled: input.enabled } : {}),
        ...(input.rolloutPercentage !== undefined
          ? { rolloutPercentage: input.rolloutPercentage }
          : {}),
      },
    });

    await this.audit.record(
      {
        actorId: actor.id,
        actorRole: actor.roles[0] ?? "ADMIN",
        action: "feature_flag.updated",
        targetType: "FeatureFlag",
        targetId: key,
        before: { enabled: before.enabled, rolloutPercentage: before.rolloutPercentage },
        after: { enabled: after.enabled, rolloutPercentage: after.rolloutPercentage },
      },
      request,
    );

    return { key: after.key, enabled: after.enabled, rolloutPercentage: after.rolloutPercentage };
  }

  async auditLogs(query: { limit: number; cursor?: string }) {
    const logs = await this.prisma.auditLog.findMany({
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      take: query.limit + 1,
      ...(query.cursor ? { cursor: { id: query.cursor }, skip: 1 } : {}),
      include: { actor: { select: { email: true } } },
    });
    const hasMore = logs.length > query.limit;
    const page = hasMore ? logs.slice(0, query.limit) : logs;
    return {
      logs: page.map((log) => ({
        id: log.id,
        action: log.action,
        actor: log.actor ? maskEmail(log.actor.email) : "system",
        targetType: log.targetType,
        targetId: log.targetId,
        createdAt: log.createdAt,
        requestId: log.requestId,
      })),
      nextCursor: hasMore ? (page[page.length - 1]?.id ?? null) : null,
    };
  }
}
