import { Controller, Get, Header, ServiceUnavailableException } from "@nestjs/common";
import { Public } from "../../common/decorators";
import { PrismaService } from "../../infra/prisma.service";
import { SupabaseStorageService } from "../../infra/supabase-storage.service";

@Controller("health")
export class HealthController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: SupabaseStorageService,
  ) {}

  @Public()
  @Get("live")
  @Header("Cache-Control", "no-store")
  live() {
    return { status: "ok", timestamp: new Date().toISOString() };
  }

  @Public()
  @Get("ready")
  @Header("Cache-Control", "no-store")
  async ready() {
    const started = Date.now();
    try {
      await this.prisma.$queryRaw`SELECT 1`;
    } catch {
      // 503 tells load balancers and uptime checks "not ready", not "the app is broken".
      throw new ServiceUnavailableException("Database is not ready.");
    }
    return {
      status: "ok",
      checks: {
        database: "up",
        // Asset uploads are optional; absence of credentials must not fail readiness.
        storage: this.storage.enabled ? "configured" : "not_configured",
      },
      latencyMs: Date.now() - started,
      timestamp: new Date().toISOString(),
    };
  }
}
