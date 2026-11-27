import { randomUUID } from "node:crypto";
import { NestFactory } from "@nestjs/core";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import type { NextFunction, Response } from "express";
import { AppModule } from "./app.module";
import { AllExceptionsFilter } from "./common/filters";
import { JsonLogger } from "./common/logger";
import type { RequestWithContext } from "./common/request-types";
import { allowedOrigins, env } from "./config/env";

/**
 * Builds the HTTP application without binding a port.
 *
 * Kept separate from the entrypoint because the same wiring has to work in three places:
 * a long-lived local process, a container, and Vercel's Node.js runtime (which detects the
 * `listen()` call in `server.ts` and routes requests to it).
 */
export async function createApp(): Promise<NestExpressApplication> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { bufferLogs: true });
  app.useLogger(new JsonLogger());
  // Behind Vercel, Cloudflare or a load balancer the client IP is in X-Forwarded-For.
  app.set("trust proxy", 1);
  app.disable("x-powered-by");

  app.use((request: RequestWithContext, response: Response, next: NextFunction) => {
    const requestId = request.header("x-request-id")?.slice(0, 80) ?? randomUUID();
    request.requestId = requestId;
    response.setHeader("x-request-id", requestId);
    next();
  });

  app.use(
    helmet({
      contentSecurityPolicy: env.NODE_ENV === "production" ? undefined : false,
      crossOriginResourcePolicy: { policy: "cross-origin" },
    }),
  );
  app.use(cookieParser());

  app.enableCors({
    origin: allowedOrigins,
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["content-type", "authorization", "x-request-id", "idempotency-key"],
    exposedHeaders: ["x-request-id", "retry-after"],
    maxAge: 600,
  });

  app.setGlobalPrefix("api/v1");
  app.useGlobalFilters(new AllExceptionsFilter());

  if (env.NODE_ENV !== "production") {
    const config = new DocumentBuilder()
      .setTitle("Prashnex API")
      .setDescription(
        "MCQ exam preparation API. Session cookie auth for web; bearer support reserved for native clients.",
      )
      .setVersion("1.0")
      .addCookieAuth("px_session")
      .addBearerAuth()
      .build();
    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup("docs", app, document, {
      swaggerOptions: { persistAuthorization: true },
    });
  }

  return app;
}
