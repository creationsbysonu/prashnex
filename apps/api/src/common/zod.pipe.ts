import type { PipeTransform } from "@nestjs/common";
import type { ZodTypeAny, z } from "zod";

/** Validates and replaces the payload with the parsed value (stripping unknown keys). */
export class ZodPipe<T extends ZodTypeAny> implements PipeTransform<unknown, z.infer<T>> {
  constructor(private readonly schema: T) {}

  transform(value: unknown): z.infer<T> {
    return this.schema.parse(value) as z.infer<T>;
  }
}
