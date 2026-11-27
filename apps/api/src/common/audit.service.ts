import { Injectable } from "@nestjs/common";
import type { Role } from "@prashnex/types";
import { PrismaService } from "../infra/prisma.service";
import { hashIp } from "./privacy";
import type { RequestWithContext } from "./request-types";

export interface AuditInput {
  actorId?: string | null;
  actorRole?: Role | null;
  action: string;
  targetType: string;
  targetId?: string | null;
  before?: unknown;
  after?: unknown;
}

@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  async record(input: AuditInput, request?: RequestWithContext): Promise<void> {
    await this.prisma.auditLog.create({
      data: {
        actorId: input.actorId ?? null,
        actorRole: input.actorRole ?? null,
        action: input.action,
        targetType: input.targetType,
        targetId: input.targetId ?? null,
        before: input.before === undefined ? undefined : JSON.parse(JSON.stringify(input.before)),
        after: input.after === undefined ? undefined : JSON.parse(JSON.stringify(input.after)),
        ipHash: hashIp(request?.ip),
        requestId: request?.requestId,
      },
    });
  }
}
