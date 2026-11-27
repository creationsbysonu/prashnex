import {
  ArgumentsHost,
  Catch,
  HttpException,
  HttpStatus,
  Logger,
  type ExceptionFilter,
} from "@nestjs/common";
import type { Response } from "express";
import { ZodError } from "zod";
import type { ProblemDetails } from "@prashnex/types";
import type { RequestWithContext } from "./request-types";

/** RFC 7807-style errors. Unknown exceptions never leak stack traces or SQL to clients. */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger("ExceptionFilter");

  catch(exception: unknown, host: ArgumentsHost): void {
    const context = host.switchToHttp();
    const response = context.getResponse<Response>();
    const request = context.getRequest<RequestWithContext>();
    const requestId = request.requestId;

    if (exception instanceof ZodError) {
      const errors: Record<string, string[]> = {};
      for (const issue of exception.issues) {
        const key = issue.path.join(".") || "_";
        errors[key] = [...(errors[key] ?? []), issue.message];
      }
      const problem: ProblemDetails = {
        type: "https://prashnex.app/problems/validation",
        title: "Validation failed",
        status: HttpStatus.BAD_REQUEST,
        detail: "One or more fields are invalid.",
        requestId,
        errors,
      };
      response.status(HttpStatus.BAD_REQUEST).json(problem);
      return;
    }

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const payload = exception.getResponse();
      const detail =
        typeof payload === "string"
          ? payload
          : typeof payload === "object" && payload !== null && "message" in payload
            ? Array.isArray((payload as { message: unknown }).message)
              ? (payload as { message: string[] }).message.join(" ")
              : String((payload as { message: unknown }).message)
            : exception.message;

      const problem: ProblemDetails = {
        type: `https://prashnex.app/problems/${status}`,
        title: status === 401 ? "Authentication required" : status === 403 ? "Not permitted" : exception.name,
        status,
        detail,
        requestId,
      };
      response.status(status).json(problem);
      return;
    }

    this.logger.error(
      JSON.stringify({
        event: "unhandled_exception",
        requestId,
        message: exception instanceof Error ? exception.message : "unknown",
        stack: exception instanceof Error ? exception.stack : undefined,
      }),
    );

    const problem: ProblemDetails = {
      type: "https://prashnex.app/problems/internal",
      title: "Something went wrong",
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      detail: "The request could not be completed. Please try again.",
      requestId,
    };
    response.status(HttpStatus.INTERNAL_SERVER_ERROR).json(problem);
  }
}
