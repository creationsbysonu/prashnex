import { ConsoleLogger, type LogLevel } from "@nestjs/common";
import { env } from "../config/env";

/** JSON logs to stdout so the platform log pipeline can index structured fields. */
export class JsonLogger extends ConsoleLogger {
  private readonly order: LogLevel[] = ["fatal", "error", "warn", "log", "debug", "verbose"];
  private readonly threshold: number;

  constructor() {
    super("Prashnex");
    this.threshold = this.order.indexOf(
      env.LOG_LEVEL === "debug"
        ? "debug"
        : env.LOG_LEVEL === "warn"
          ? "warn"
          : env.LOG_LEVEL === "error"
            ? "error"
            : "log",
    );
  }

  private emit(level: LogLevel, message: unknown, context?: string): void {
    if (this.order.indexOf(level) > this.threshold) return;
    const output = {
      timestamp: new Date().toISOString(),
      level,
      service: "api",
      context: context ?? "Prashnex",
      message: typeof message === "string" ? message : JSON.stringify(message),
    };
    // JSON logs are the contract with the log pipeline.
    // eslint-disable-next-line no-console
    console.log(JSON.stringify(output));
  }

  override log(message: unknown, context?: string): void {
    this.emit("log", message, context);
  }

  override error(message: unknown, stack?: string, context?: string): void {
    this.emit("error", stack ? { message, stack } : message, context);
  }

  override warn(message: unknown, context?: string): void {
    this.emit("warn", message, context);
  }

  override debug(message: unknown, context?: string): void {
    this.emit("debug", message, context);
  }

  override verbose(message: unknown, context?: string): void {
    this.emit("verbose", message, context);
  }
}
