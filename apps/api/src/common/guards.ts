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
import { can, type Permission, type Role } from "@prashnex/types";
import { allowedOrigins, env } from "../config/env";
import type { RequestWithContext } from "./request-types";
import {
  IS_PUBLIC_KEY,
  PERMISSIONS_KEY,
  RATE_LIMIT_KEY,
  type RateLimitOptions,
} from "./decorators";
import { SessionService } from "../modules/auth/session.service";

@Injectable()
export class SessionGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly sessions: SessionService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<RequestWithContext>();
    const token =
      (request.cookies?.px_session as string | undefined) ??
      request.header("authorization")?.replace(/^Bearer\s+/i, "");

    if (token) {
      const user = await this.sessions.resolve(token);
      if (user) request.user = user;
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
      return true;
    }
    if (bucket.count >= options.limit) {
      throw new HttpException("Too many requests. Please wait a moment.", HttpStatus.TOO_MANY_REQUESTS);
    }
    bucket.count += 1;
    return true;
  }
}

/**
 * CSRF defence-in-depth for cookie-authenticated mutations: validate Origin against the
 * allowlist. Requests without Origin are rejected in production (browsers always send it).
 */
@Injectable()
export class OriginGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<RequestWithContext>();
    const unsafe = !["GET", "HEAD", "OPTIONS"].includes(request.method);
    if (!unsafe) return true;
    if (!request.cookies?.px_session) return true;

    const origin = request.header("origin");
    if (!origin) {
      if (env.NODE_ENV === "production") throw new ForbiddenException("Origin required.");
      return true;
    }
    if (!allowedOrigins.includes(origin)) {
      throw new ForbiddenException("Cross-origin request rejected.");
    }
    return true;
  }
}

export function roleList(roles: readonly Role[]): Role[] {
  return [...roles];
}
