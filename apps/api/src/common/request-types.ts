import type { Role } from "@prashnex/types";
import type { Request } from "express";

export interface SessionUser {
  id: string;
  email: string;
  displayName: string;
  locale: "en" | "ne";
  roles: Role[];
  sessionId: string;
  onboardingCompleted: boolean;
}

export interface RequestWithContext extends Request {
  requestId: string;
  user?: SessionUser;
  authMethod?: "cookie" | "bearer";
}
