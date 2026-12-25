import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from "@nestjs/common";
import { createHash } from "node:crypto";
import type { Response } from "express";
import { z } from "zod";
import type { Role } from "@prashnex/types";
import { PrismaService } from "../../infra/prisma.service";
import { allowedOrigins, env } from "../../config/env";
import type { RequestWithContext } from "../../common/request-types";
import { AuditService } from "../../common/audit.service";
import { GoogleOidcService } from "./google-oidc.service";
import {
  clearCookieOptions,
  OAUTH_COOKIE,
  SessionService,
  sessionCookieOptions,
} from "./session.service";

const OAUTH_TTL_MS = 10 * 60 * 1000;

export const devSignInSchema = z.object({
  email: z.string().email().max(254),
  displayName: z.string().trim().min(2).max(80).optional(),
});

export interface SignInResult {
  userId: string;
  locale: "en" | "ne";
  onboardingCompleted: boolean;
  redirectTo: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly google: GoogleOidcService,
    private readonly sessions: SessionService,
    private readonly audit?: AuditService,
  ) {}

  async beginGoogle(returnTo: string | undefined, response: Response): Promise<{ url: string }> {
    if (!this.google.isConfigured()) {
      throw new ForbiddenException(
        "Google sign-in is not configured in this environment. Use the development sign-in.",
      );
    }
    const pkce = this.google.createPkce();
    const transaction = await this.prisma.oAuthTransaction.create({
      data: {
        stateHash: createHash("sha256").update(pkce.state).digest("hex"),
        codeVerifier: pkce.codeVerifier,
        nonce: pkce.nonce,
        returnTo: this.sanitizeReturnTo(returnTo),
        expiresAt: new Date(Date.now() + OAUTH_TTL_MS),
      },
    });

    response.cookie(OAUTH_COOKIE, transaction.id, {
      ...sessionCookieOptions(),
      maxAge: OAUTH_TTL_MS,
    });

    return { url: this.google.buildAuthorizationUrl(pkce) };
  }

  async completeGoogle(input: {
    code: string;
    state: string;
    transactionId: string | undefined;
    request: RequestWithContext;
    response: Response;
  }): Promise<SignInResult> {
    if (!input.transactionId) {
      throw new UnauthorizedException("Sign-in session expired. Please try again.");
    }

    const transaction = await this.prisma.oAuthTransaction.findUnique({
      where: { id: input.transactionId },
    });
    if (
      !transaction ||
      transaction.consumedAt ||
      transaction.expiresAt <= new Date() ||
      !this.google.verifyState(transaction.stateHash, input.state)
    ) {
      throw new UnauthorizedException("Sign-in session expired. Please try again.");
    }

    await this.prisma.oAuthTransaction.update({
      where: { id: transaction.id },
      data: { consumedAt: new Date() },
    });
    input.response.clearCookie(OAUTH_COOKIE, clearCookieOptions());

    const profile = await this.google.exchangeAndVerify({
      code: input.code,
      codeVerifier: transaction.codeVerifier,
      expectedNonce: transaction.nonce,
    });

    const user = await this.findOrCreateGoogleUser(profile);
    if (user.status !== "ACTIVE" || user.deletedAt) {
      throw new ForbiddenException("This account is not available.");
    }

    await this.sessions.create(user.id, input.request, input.response);
    void this.audit
      ?.record(
        { actorId: user.id, action: "auth.sign_in", targetType: "auth", targetId: user.id },
        input.request,
      )
      .catch(() => undefined);

    return {
      userId: user.id,
      locale: (user.preference?.locale ?? "en") as "en" | "ne",
      onboardingCompleted: Boolean(user.profile?.onboardingCompletedAt),
      redirectTo: transaction.returnTo ?? "",
    };
  }

  private async findOrCreateGoogleUser(profile: {
    sub: string;
    email: string;
    emailVerified: boolean;
    name?: string;
    picture?: string;
  }) {
    const existingIdentity = await this.prisma.identityProviderAccount.findUnique({
      where: { provider_providerAccountId: { provider: "GOOGLE", providerAccountId: profile.sub } },
      include: { user: { include: { profile: true, preference: true } } },
    });
    if (existingIdentity) {
      await this.prisma.identityProviderAccount.update({
        where: { id: existingIdentity.id },
        data: { lastUsedAt: new Date(), providerEmail: profile.email },
      });
      return existingIdentity.user;
    }

    const existingUser = await this.prisma.user.findUnique({
      where: { emailNormalized: profile.email },
      include: { profile: true, preference: true },
    });

    if (existingUser) {
      if (!existingUser.emailVerified) {
        // Never silently link an unverified email to an existing account.
        throw new ForbiddenException("This email is already registered. Please contact support.");
      }
      await this.prisma.identityProviderAccount.create({
        data: {
          userId: existingUser.id,
          provider: "GOOGLE",
          providerAccountId: profile.sub,
          providerEmail: profile.email,
          lastUsedAt: new Date(),
        },
      });
      return existingUser;
    }

    const learnerRole = await this.prisma.role.findUnique({ where: { name: "LEARNER" } });
    if (!learnerRole) throw new Error("LEARNER role is missing; run the seed.");

    return this.prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email: profile.email,
          emailNormalized: profile.email,
          emailVerified: true,
          lastLoginAt: new Date(),
          profile: {
            create: {
              displayName:
                profile.name?.trim().slice(0, 80) ?? profile.email.split("@")[0] ?? "Learner",
              avatarUrl: profile.picture,
            },
          },
          preference: { create: {} },
          roles: { create: { roleId: learnerRole.id } },
          identities: {
            create: {
              provider: "GOOGLE",
              providerAccountId: profile.sub,
              providerEmail: profile.email,
              lastUsedAt: new Date(),
            },
          },
        },
        include: { profile: true, preference: true },
      });
      return user;
    });
  }

  /** Local-only shortcut for smoke tests and offline development. Never enabled in production. */
  async devSignIn(
    input: z.infer<typeof devSignInSchema>,
    request: RequestWithContext,
    response: Response,
  ): Promise<SignInResult> {
    if (!env.DEV_AUTH_ENABLED || env.NODE_ENV === "production") {
      throw new NotFoundException();
    }
    const email = input.email.toLowerCase();
    const existing = await this.prisma.user.findUnique({
      where: { emailNormalized: email },
      include: { profile: true, preference: true, roles: { include: { role: true } } },
    });

    let user = existing;
    if (!user) {
      const learnerRole = await this.prisma.role.findUnique({ where: { name: "LEARNER" } });
      if (!learnerRole) throw new Error("LEARNER role is missing; run the seed.");
      user = await this.prisma.user.create({
        data: {
          email,
          emailNormalized: email,
          emailVerified: true,
          lastLoginAt: new Date(),
          profile: {
            create: {
              displayName: input.displayName ?? email.split("@")[0] ?? "Learner",
            },
          },
          preference: { create: {} },
          roles: { create: { roleId: learnerRole.id } },
        },
        include: { profile: true, preference: true, roles: { include: { role: true } } },
      });
    }

    if (user.status !== "ACTIVE") throw new ForbiddenException("This account is not available.");
    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });
    await this.sessions.create(user.id, request, response);
    void this.audit
      ?.record(
        { actorId: user.id, action: "auth.sign_in", targetType: "auth", targetId: user.id },
        request,
      )
      .catch(() => undefined);

    return {
      userId: user.id,
      locale: (user.preference?.locale ?? "en") as "en" | "ne",
      onboardingCompleted: Boolean(user.profile?.onboardingCompletedAt),
      redirectTo: "",
    };
  }

  async logout(
    userId: string,
    sessionId: string,
    response: Response,
    request?: RequestWithContext,
  ): Promise<void> {
    await this.sessions.revoke(userId, sessionId);
    this.sessions.clearCookie(response);
    void this.audit
      ?.record(
        { actorId: userId, action: "auth.sign_out", targetType: "session", targetId: sessionId },
        request,
      )
      .catch(() => undefined);
  }

  async roles(userId: string): Promise<Role[]> {
    const roles = await this.prisma.userRole.findMany({
      where: { userId },
      include: { role: true },
    });
    return roles.map((entry) => entry.role.name as Role);
  }

  sanitizeReturnTo(returnTo: string | undefined): string | null {
    if (!returnTo) return null;
    if (returnTo.startsWith("/") && !returnTo.startsWith("//")) {
      return returnTo.slice(0, 512);
    }

    // The admin portal is a separate origin. Only allow absolute redirects to an origin
    // explicitly configured in WEB_ORIGIN/ADMIN_ORIGIN, never to an arbitrary URL.
    try {
      const url = new URL(returnTo);
      if (url.protocol !== "https:" && url.protocol !== "http:") {
        throw new BadRequestException("Invalid return path.");
      }
      if (!allowedOrigins.includes(url.origin)) {
        throw new BadRequestException("Invalid return path.");
      }
      return url.toString().slice(0, 512);
    } catch {
      throw new BadRequestException("Invalid return path.");
    }
  }
}
