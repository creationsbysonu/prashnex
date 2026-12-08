import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { AppModule } from "./app.module";
import { configureApp } from "./configure-app";
import { env } from "./config/env";

/**
 * HTTP entrypoint.
 *
 * Vercel's NestJS detector searches the build output for a well-known filename that imports
 * `@nestjs/core`, so the Nest factory is created here rather than in `configure-app.ts`. A `listen()` call
 * during module startup is treated as the server to route every request to; the port is ignored
 * there. The same file is the process entrypoint locally and in the container
 * (`node dist/server.js`).
 */
async function start(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { bufferLogs: true });
  configureApp(app);
  await app.listen(env.PORT, "0.0.0.0");
  // eslint-disable-next-line no-console
  console.log(
    JSON.stringify({
      level: "log",
      service: "api",
      message: "Prashnex API listening",
      port: env.PORT,
      env: env.NODE_ENV,
    }),
  );
}

void start();
