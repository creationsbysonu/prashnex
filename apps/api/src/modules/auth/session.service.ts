import { Injectable } from "@nestjs/common";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import type { Response } from "express";
import type { Role } from "@prashnex/types";
import { PrismaService } from "../../infra/prisma.service";
import { hashIp, hashToken } from "../../common/privacy";
import { env } from "../../config/env";
import type { RequestWithContext, SessionUser } from "../../common/request-types";

export const SESSION_COOKIE = "px_session";
export const CSRF_COOKIE = "px_csrf";
export const CSRF_HEADER = "x-csrf-token";
export const OAUTH_COOKIE = "px_oauth";

export const SESSION_IDLE_MS = env.SESSION_IDLE_MINUTES * 60 * 1000;
export const SESSION_ABSOLUTE_MS = env.SESSION_ABSOLUTE_DAYS * 24 * 60 * 60 * 1000;
/** Backwards-compatible alias for the maximum session lifetime. */
export const SESSION_TTL_MS = SESSION_ABSOLUTE_MS;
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
    priority: "high" as const,
    ...(env.COOKIE_DOMAIN ? { domain: env.COOKIE_DOMAIN } : {}),
  };
}

/** Readable by same-origin script so it can echo the token in `x-csrf-token`. */
export function csrfCookieOptions() {
  return {
    httpOnly: false,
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

/** CSRF token bound to the raw session token with a server-side key. */
export function csrfTokenForSession(token: string): string {
  return createHmac("sha256", env.SESSION_SECRET).update(`csrf:${token}`).digest("base64url");
}

export function verifyCsrfToken(sessionToken: string, supplied: string | undefined): boolean {
  if (!supplied) return false;
  const expected = Buffer.from(csrfTokenForSession(sessionToken));
  const actual = Buffer.from(supplied);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

export interface SessionTiming {
  createdAt: Date;
  lastSeenAt: Date;
  expiresAt: Date;
  revokedAt?: Date | null;
}

/** A session ends at the fixed `expiresAt` deadline or after the idle window, whichever is first. */
export function isSessionExpired(session: SessionTiming, now: Date): boolean {
  return (
    Boolean(session.revokedAt) ||
    session.expiresAt <= now ||
    now.getTime() - session.lastSeenAt.getTime() >= SESSION_IDLE_MS
  );
}

export function nextSessionDeadline(createdAt: Date, now: Date): Date {
  const idleDeadline = now.getTime() + SESSION_IDLE_MS;
  const absoluteDeadline = createdAt.getTime() + SESSION_ABSOLUTE_MS;
  return new Date(Math.min(idleDeadline, absoluteDeadline));
}

@Injectable()
export class SessionService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, request: RequestWithContext, response: Response): Promise<string> {
    const token = randomBytes(32).toString("base64url");
    const now = new Date();
    await this.prisma.session.create({
      data: {
        userId,
        tokenHash: hashToken(token),
        userAgent: request.header("user-agent")?.slice(0, 512),
        ipHash: hashIp(request.ip),
        createdAt: now,
        lastSeenAt: now,
        expiresAt: nextSessionDeadline(now, now),
      },
    });

    response.cookie(SESSION_COOKIE, token, {
      ...sessionCookieOptions(),
      maxAge: SESSION_ABSOLUTE_MS,
    });
    response.cookie(CSRF_COOKIE, csrfTokenForSession(token), {
      ...csrfCookieOptions(),
      maxAge: SESSION_ABSOLUTE_MS,
    });
    return token;
  }

  async resolve(token: string, response?: Response): Promise<SessionUser | null> {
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
      isSessionExpired(session, now) ||
      now.getTime() - session.lastSeenAt.getTime() >= SESSION_IDLE_MS ||
      session.user.status !== "ACTIVE" ||
      session.user.deletedAt
    ) {
      if (session && !session.revokedAt) {
        // Best-effort revocation of expired or idle sessions.
        void this.prisma.session
          .updateMany({
            where: { id: session.id, revokedAt: null },
            data: { revokedAt: now },
          })
          .catch(() => undefined);
      }
      return null;
    }

    if (now.getTime() - session.lastSeenAt.getTime() > TOUCH_INTERVAL_MS) {
      // Sliding expiry (capped by the absolute lifetime). Best-effort and never blocks a request.
      const expiresAt = nextSessionDeadline(session.createdAt, now);
      void this.prisma.session
        .update({ where: { id: session.id }, data: { lastSeenAt: now, expiresAt } })
        .catch(() => undefined);
      if (response) {
        response.cookie(SESSION_COOKIE, token, {
          ...sessionCookieOptions(),
          maxAge: Math.max(0, expiresAt.getTime() - now.getTime()),
        });
      }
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
      where: {
        userId,
        revokedAt: null,
        expiresAt: { gt: new Date() },
        lastSeenAt: { gt: new Date(Date.now() - SESSION_IDLE_MS) },
      },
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
    response.clearCookie(CSRF_COOKIE, clearCookieOptions());
  }
}
