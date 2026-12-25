import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  HttpException,
  HttpStatus,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import type { Response } from "express";
import { can, type Permission, type Role } from "@prashnex/types";
import { allowedOrigins, env } from "../config/env";
import type { RequestWithContext } from "./request-types";
import {
  IS_PUBLIC_KEY,
  PERMISSIONS_KEY,
  RATE_LIMIT_KEY,
  type RateLimitOptions,
} from "./decorators";
import {
  CSRF_COOKIE,
  CSRF_HEADER,
  csrfCookieOptions,
  csrfTokenForSession,
  SessionService,
  SESSION_COOKIE,
  verifyCsrfToken,
} from "../modules/auth/session.service";

const SESSION_TOKEN_PATTERN = /^[A-Za-z0-9_-]{32,128}$/;

@Injectable()
export class SessionGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly sessions: SessionService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<RequestWithContext>();
    const response = context.switchToHttp().getResponse<Response>();
    const cookieToken = request.cookies?.[SESSION_COOKIE] as string | undefined;
    const bearerToken = request.header("authorization")?.replace(/^Bearer\s+/i, "");
    const token = cookieToken ?? bearerToken;

    if (token && SESSION_TOKEN_PATTERN.test(token)) {
      const user = await this.sessions.resolve(token, response);
      if (user) {
        request.user = user;
        request.authMethod = cookieToken ? "cookie" : "bearer";
        // Restore the CSRF cookie for older sessions so the browser can echo it.
        if (cookieToken) {
          const expected = csrfTokenForSession(cookieToken);
          if (request.cookies?.[CSRF_COOKIE] !== expected) {
            response.cookie(CSRF_COOKIE, expected, csrfCookieOptions());
          }
        }
      }
    }

    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;
    if (!request.user) throw new UnauthorizedException("Sign in to continue.");
    return true;
  }
}

@Injectable()
export class PermissionGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<Permission[]>(PERMISSIONS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!required || required.length === 0) return true;

    const request = context.switchToHttp().getRequest<RequestWithContext>();
    if (!request.user) throw new UnauthorizedException();
    const allowed = required.every((permission) => can(request.user?.roles ?? [], permission));
    if (!allowed) throw new ForbiddenException("Your role does not permit this action.");
    return true;
  }
}

const buckets = new Map<string, { count: number; resetAt: number }>();
let lastSweep = Date.now();

/** Fixed-window limiter. Single-instance for now; Redis-backed limiter documented as next step. */
@Injectable()
export class RateLimitGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const options = this.reflector.getAllAndOverride<RateLimitOptions>(RATE_LIMIT_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!options) return true;

    const request = context.switchToHttp().getRequest<RequestWithContext>();
    const response = context.switchToHttp().getResponse<Response>();
    const identity =
      options.scope === "user" ? (request.user?.id ?? request.ip ?? "unknown") : (request.ip ?? "unknown");
    const route = `${request.method}:${request.route?.path ?? request.path}`;
    const key = `${route}:${identity}`;
    const now = Date.now();

    if (now - lastSweep > 60_000) {
      for (const [bucketKey, bucket] of buckets) {
        if (bucket.resetAt <= now) buckets.delete(bucketKey);
      }
      lastSweep = now;
    }

    const bucket = buckets.get(key);
    if (!bucket || bucket.resetAt <= now) {
      buckets.set(key, { count: 1, resetAt: now + options.windowMs });
      response.setHeader("x-ratelimit-limit", String(options.limit));
      response.setHeader("x-ratelimit-remaining", String(Math.max(0, options.limit - 1)));
      return true;
    }
    if (bucket.count >= options.limit) {
      const retryAfter = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
      response.setHeader("retry-after", String(retryAfter));
      response.setHeader("x-ratelimit-remaining", "0");
      throw new HttpException("Too many requests. Please wait a moment.", HttpStatus.TOO_MANY_REQUESTS);
    }
    bucket.count += 1;
    response.setHeader("x-ratelimit-limit", String(options.limit));
    response.setHeader("x-ratelimit-remaining", String(Math.max(0, options.limit - bucket.count)));
    return true;
  }
}

/**
 * CSRF defence-in-depth for cookie-authenticated mutations:
 * 1. validate Origin against the allowlist;
 * 2. reject cross-site fetch metadata;
 * 3. require the per-session CSRF token in `x-csrf-token`.
 * Bearer-token requests are not cookie-authenticated and skip this check.
 */
@Injectable()
export class OriginGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<RequestWithContext>();
    const unsafe = !["GET", "HEAD", "OPTIONS"].includes(request.method);
    if (!unsafe) return true;
    const sessionToken = request.cookies?.[SESSION_COOKIE] as string | undefined;
    if (!sessionToken) return true;

    const origin = request.header("origin");
    if (!origin) {
      if (env.NODE_ENV === "production") throw new ForbiddenException("Origin required.");
    } else if (!allowedOrigins.includes(origin)) {
      throw new ForbiddenException("Cross-origin request rejected.");
    }

    const fetchSite = request.header("sec-fetch-site");
    if (fetchSite && !["same-origin", "same-site", "none"].includes(fetchSite)) {
      throw new ForbiddenException("Cross-site request rejected.");
    }

    if (!verifyCsrfToken(sessionToken, request.header(CSRF_HEADER))) {
      throw new ForbiddenException("Missing or invalid security token. Refresh the page and try again.");
    }
    return true;
  }
}

export function roleList(roles: readonly Role[]): Role[] {
  return [...roles];
}
