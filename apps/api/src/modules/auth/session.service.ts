import { Injectable } from "@nestjs/common";
import { randomBytes } from "node:crypto";
import type { Response } from "express";
import type { Role } from "@prashnex/types";
import { PrismaService } from "../../infra/prisma.service";
import { hashIp, hashToken } from "../../common/privacy";
import { env } from "../../config/env";
import type { RequestWithContext, SessionUser } from "../../common/request-types";

export const SESSION_COOKIE = "px_session";
export const OAUTH_COOKIE = "px_oauth";
export const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const TOUCH_INTERVAL_MS = 5 * 60 * 1000;

/**
 * Session cookies are host-only locally. In production, set COOKIE_DOMAIN to the parent
 * domain so the learner site and admin portal on separate subdomains share the session.
 */
export function sessionCookieOptions() {
  return {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    ...(env.COOKIE_DOMAIN ? { domain: env.COOKIE_DOMAIN } : {}),
  };
}

export function clearCookieOptions() {
  return {
    path: "/",
    ...(env.COOKIE_DOMAIN ? { domain: env.COOKIE_DOMAIN } : {}),
  };
}

@Injectable()
export class SessionService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, request: RequestWithContext, response: Response): Promise<string> {
    const token = randomBytes(32).toString("base64url");
    await this.prisma.session.create({
      data: {
        userId,
        tokenHash: hashToken(token),
        userAgent: request.header("user-agent")?.slice(0, 512),
        ipHash: hashIp(request.ip),
        expiresAt: new Date(Date.now() + SESSION_TTL_MS),
      },
    });

    response.cookie(SESSION_COOKIE, token, {
      ...sessionCookieOptions(),
      maxAge: SESSION_TTL_MS,
    });
    return token;
  }

  async resolve(token: string): Promise<SessionUser | null> {
    const session = await this.prisma.session.findUnique({
      where: { tokenHash: hashToken(token) },
      include: {
        user: {
          include: {
            profile: true,
            preference: true,
            roles: { include: { role: true } },
          },
        },
      },
    });

    const now = new Date();
    if (
      !session ||
      session.revokedAt ||
      session.expiresAt <= now ||
      session.user.status !== "ACTIVE" ||
      session.user.deletedAt
    ) {
      return null;
    }

    if (now.getTime() - session.lastSeenAt.getTime() > TOUCH_INTERVAL_MS) {
      // Last-seen updates are best-effort and never block a request.
      void this.prisma.session
        .update({ where: { id: session.id }, data: { lastSeenAt: now } })
        .catch(() => undefined);
    }

    return {
      id: session.user.id,
      email: session.user.email,
      displayName:
        session.user.profile?.displayName ?? session.user.email.split("@")[0] ?? "Learner",
      locale: (session.user.preference?.locale ?? "en") as "en" | "ne",
      roles: session.user.roles.map((entry) => entry.role.name as Role),
      sessionId: session.id,
      onboardingCompleted: Boolean(session.user.profile?.onboardingCompletedAt),
    };
  }

  async list(userId: string, currentSessionId: string) {
    const sessions = await this.prisma.session.findMany({
      where: { userId, revokedAt: null, expiresAt: { gt: new Date() } },
      orderBy: { lastSeenAt: "desc" },
      select: {
        id: true,
        userAgent: true,
        createdAt: true,
        lastSeenAt: true,
        expiresAt: true,
      },
    });
    return sessions.map((session) => ({
      ...session,
      current: session.id === currentSessionId,
    }));
  }

  async revoke(userId: string, sessionId: string): Promise<void> {
    await this.prisma.session.updateMany({
      where: { id: sessionId, userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async revokeAll(userId: string, exceptSessionId?: string): Promise<void> {
    await this.prisma.session.updateMany({
      where: {
        userId,
        revokedAt: null,
        ...(exceptSessionId ? { id: { not: exceptSessionId } } : {}),
      },
      data: { revokedAt: new Date() },
    });
  }

  clearCookie(response: Response): void {
    response.clearCookie(SESSION_COOKIE, clearCookieOptions());
  }
}
