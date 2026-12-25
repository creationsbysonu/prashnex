import { randomUUID } from "node:crypto";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import type { NextFunction, Response } from "express";
import { AllExceptionsFilter } from "./common/filters";
import { JsonLogger } from "./common/logger";
import type { RequestWithContext } from "./common/request-types";
import { allowedOrigins, env } from "./config/env";

/**
 * Applies the shared HTTP wiring to an already-created Nest application.
 *
 * Creating the application lives in `server.ts` on purpose: Vercel's Node builder searches the
 * build output for a well-known entry filename (`app`, `index`, `server`, `main`) and would pick
 * a `dist/app.js` over the real entrypoint. This module deliberately does not compile to one of
 * those names, so `dist/server.js` is the only candidate.
 */
export function configureApp(app: NestExpressApplication): void {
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
      contentSecurityPolicy:
        env.NODE_ENV === "production"
          ? {
              useDefaults: false,
              directives: {
                defaultSrc: ["'none'"],
                frameAncestors: ["'none'"],
                baseUri: ["'none'"],
                formAction: ["'none'"],
              },
            }
          : false,
      frameguard: { action: "deny" },
      crossOriginResourcePolicy: { policy: "cross-origin" },
      crossOriginOpenerPolicy: { policy: "same-origin" },
      referrerPolicy: { policy: "no-referrer" },
      hsts: {
        maxAge: 63072000,
        includeSubDomains: true,
        preload: true,
      },
    }),
  );
  app.use(cookieParser());
  // CSV imports arrive as JSON text; raise the default 100kb JSON ceiling for that payload only.
  app.useBodyParser("json", { limit: "2mb" });

  app.enableCors({
    origin: allowedOrigins,
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: [
      "content-type",
      "authorization",
      "x-request-id",
      "idempotency-key",
      "x-csrf-token",
    ],
    exposedHeaders: ["x-request-id", "retry-after", "x-ratelimit-limit", "x-ratelimit-remaining"],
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
}
