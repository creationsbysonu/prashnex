import { Injectable } from "@nestjs/common";
import { createHash } from "node:crypto";
import { PrismaService } from "../infra/prisma.service";
import type { SessionUser } from "./request-types";

export const DAILY_CHALLENGE_FLAG = "daily_challenge";

/** Stable percentage bucket so a rollout never flips for the same user between requests. */
export function rolloutBucket(key: string, userId: string): number {
  return createHash("sha256").update(`${key}:${userId}`).digest().readUInt32BE(0) % 100;
}

@Injectable()
export class FeatureFlagsService {
  constructor(private readonly prisma: PrismaService) {}

  async isEnabled(key: string, user?: Pick<SessionUser, "id" | "roles">): Promise<boolean> {
    const flag = await this.prisma.featureFlag.findUnique({
      where: { key },
      include: { overrides: true },
    });
    if (!flag) return false;

    if (user) {
      const userOverride = flag.overrides.find((override) => override.userId === user.id);
      if (userOverride) return userOverride.enabled;
      const roleOverride = flag.overrides.find(
        (override) => override.role !== null && user.roles.includes(override.role),
      );
      if (roleOverride) return roleOverride.enabled;
    }

    if (flag.enabled) return true;
    if (!user || flag.rolloutPercentage <= 0) return false;
    return rolloutBucket(key, user.id) < flag.rolloutPercentage;
  }
}
