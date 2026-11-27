import "reflect-metadata";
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

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { bufferLogs: true });
  app.useLogger(new JsonLogger());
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

void bootstrap();
