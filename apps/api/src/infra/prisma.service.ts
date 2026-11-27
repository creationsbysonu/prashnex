import { Injectable, OnModuleDestroy } from "@nestjs/common";
import { PrismaClient } from "@prisma/client";

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleDestroy {
  /**
   * No eager `$connect()`.
   *
   * On Vercel every cold start builds a new function instance, and a transient database or pooler
   * hiccup during bootstrap would otherwise take down the whole function — including `/health/live`,
   * which exists to answer when the app itself is up. Prisma connects on the first query instead,
   * so only requests that need data fail, and `/health/ready` reports the database state honestly.
   */
  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
