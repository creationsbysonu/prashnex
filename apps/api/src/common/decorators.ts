import { SetMetadata, createParamDecorator, type ExecutionContext } from "@nestjs/common";
import type { Permission } from "@prashnex/types";
import type { RequestWithContext, SessionUser } from "./request-types";

export const IS_PUBLIC_KEY = "prashnex:isPublic";
export const PERMISSIONS_KEY = "prashnex:permissions";
export const RATE_LIMIT_KEY = "prashnex:rateLimit";

/** Marks a route as reachable without a session. Authorisation is still enforced explicitly. */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);

/** All listed permissions are required. Permissions are never inferred from the UI. */
export const RequirePermissions = (...permissions: Permission[]) =>
  SetMetadata(PERMISSIONS_KEY, permissions);

export interface RateLimitOptions {
  limit: number;
  windowMs: number;
  scope?: "ip" | "user";
}

export const RateLimit = (options: RateLimitOptions) => SetMetadata(RATE_LIMIT_KEY, options);

export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): SessionUser => {
    const request = context.switchToHttp().getRequest<RequestWithContext>();
    if (!request.user) throw new Error("CurrentUser used on an unauthenticated route");
    return request.user;
  },
);

export const RequestId = createParamDecorator(
  (_data: unknown, context: ExecutionContext): string => {
    const request = context.switchToHttp().getRequest<RequestWithContext>();
    return request.requestId;
  },
);
