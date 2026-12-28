import { z } from "zod";
import { loadDotEnv } from "./load-env";

loadDotEnv();

const DEV_SECRET = "dev-only-change-me-0000000000000000000000000000";

/** Treat an empty value in `.env` the same as an unset optional setting. */
const emptyToUndefined = <T extends z.ZodTypeAny>(schema: T) =>
  z.preprocess((value) => (typeof value === "string" && value.trim() === "" ? undefined : value), schema);

const envSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    PORT: z.coerce.number().int().positive().max(65535).default(4000),
    DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
    REDIS_URL: z.string().optional(),
    APP_URL: z.string().url().default("http://localhost:3000"),
    WEB_ORIGIN: z.string().default("http://localhost:3000"),
    ADMIN_ORIGIN: z.string().default("http://localhost:3001"),
    GOOGLE_CLIENT_ID: z.string().optional(),
    GOOGLE_CLIENT_SECRET: z.string().optional(),
    GOOGLE_REDIRECT_URI: z
      .string()
      .url()
      .default("http://localhost:4000/api/v1/auth/google/callback"),
    // Set to the parent domain in production when web and admin use different subdomains,
    // e.g. ".prashnex.com". Leave unset for localhost.
    COOKIE_DOMAIN: z
      .string()
      .trim()
      .optional()
      .transform((value) => value || undefined),
    SESSION_SECRET: z.string().min(32).default(DEV_SECRET),
    // Sessions expire after this much inactivity, and always after the absolute lifetime.
    SESSION_IDLE_MINUTES: z.coerce.number().int().min(5).max(60 * 24 * 30).default(12 * 60),
    SESSION_ABSOLUTE_DAYS: z.coerce.number().int().min(1).max(90).default(30),
    DEV_AUTH_ENABLED: z
      .enum(["true", "false"])
      .default("false")
      .transform((value) => value === "true"),
    LOG_LEVEL: z.enum(["debug", "info", "warn", "error"]).default("info"),
    // Supabase Storage. Optional locally; when a URL is present the service key is required too.
    // The service-role key is server-only and must never be exposed to the Next.js apps.
    SUPABASE_URL: z
      .string()
      .trim()
      .url()
      .optional()
      .transform((value) => value?.replace(/\/+$/, "")),
    SUPABASE_SERVICE_ROLE_KEY: z.string().trim().min(20).optional(),
    SUPABASE_STORAGE_BUCKET: z
      .string()
      .trim()
      .min(3)
      .max(63)
      .regex(/^[a-z0-9][a-z0-9-]*$/, "lowercase letters, numbers and hyphens")
      .default("question-assets"),
    // Resend email API. Optional locally; set the key and a verified sender to send daily emails.
    RESEND_API_KEY: z.string().trim().min(10).optional(),
    RESEND_API_URL: z.string().trim().url().default("https://api.resend.com"),
    EMAIL_FROM: z
      .string()
      .trim()
      .min(3)
      .max(200)
      .regex(/^[^\r\n]+$/, "must be a single line")
      .default("Prashnex <onboarding@resend.dev>"),
    // Vercel Cron sends this as a bearer token to the daily email endpoint.
    CRON_SECRET: z.string().trim().min(16).optional(),
    // Voluntary donations. Each local provider stays disabled until its settings are complete.
    // Sandbox mode is ignored when NODE_ENV is production, so test payments are never accepted live.
    ESEWA_MODE: z.enum(["sandbox", "production"]).default("sandbox"),
    ESEWA_PRODUCT_CODE: emptyToUndefined(z.string().trim().min(1).max(80).optional()),
    ESEWA_SECRET_KEY: emptyToUndefined(z.string().trim().min(1).max(200).optional()),
    ESEWA_FORM_URL: emptyToUndefined(z.string().trim().url().optional()),
    ESEWA_STATUS_URL: emptyToUndefined(z.string().trim().url().optional()),
    KHALTI_MODE: z.enum(["sandbox", "production"]).default("sandbox"),
    KHALTI_SECRET_KEY: emptyToUndefined(z.string().trim().min(1).max(300).optional()),
    KHALTI_BASE_URL: emptyToUndefined(z.string().trim().url().optional()),
    CONNECTIPS_MODE: z.enum(["sandbox", "production"]).default("sandbox"),
    CONNECTIPS_MERCHANT_ID: emptyToUndefined(
      z.string().trim().regex(/^\d{1,20}$/, "must be numeric").optional(),
    ),
    CONNECTIPS_APP_ID: emptyToUndefined(z.string().trim().min(1).max(15).optional()),
    CONNECTIPS_APP_NAME: emptyToUndefined(z.string().trim().min(1).max(30).optional()),
    CONNECTIPS_APP_PASSWORD: emptyToUndefined(z.string().trim().min(1).max(200).optional()),
    // PKCS#8 PEM private key from CREDITOR.pfx. Newlines may be written as \n.
    CONNECTIPS_PRIVATE_KEY: emptyToUndefined(z.string().trim().min(1).optional()),
    CONNECTIPS_PRIVATE_KEY_PASSPHRASE: emptyToUndefined(z.string().optional()),
    CONNECTIPS_BASE_URL: emptyToUndefined(z.string().trim().url().optional()),
    CONNECTIPS_SUCCESS_URL: emptyToUndefined(z.string().trim().url().optional()),
    CONNECTIPS_FAILURE_URL: emptyToUndefined(z.string().trim().url().optional()),
  })
  .superRefine((value, ctx) => {
    if (value.SESSION_IDLE_MINUTES > value.SESSION_ABSOLUTE_DAYS * 24 * 60) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["SESSION_IDLE_MINUTES"],
        message: "SESSION_IDLE_MINUTES cannot exceed SESSION_ABSOLUTE_DAYS.",
      });
    }
    if (Boolean(value.SUPABASE_URL) !== Boolean(value.SUPABASE_SERVICE_ROLE_KEY)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["SUPABASE_SERVICE_ROLE_KEY"],
        message: "SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set together.",
      });
    }
    if (value.SUPABASE_URL && !value.SUPABASE_URL.startsWith("https://") && value.NODE_ENV === "production") {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["SUPABASE_URL"],
        message: "SUPABASE_URL must use https in production.",
      });
    }
    if (value.NODE_ENV === "production") {
      if (value.SESSION_SECRET === DEV_SECRET) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["SESSION_SECRET"],
          message: "A unique SESSION_SECRET is required in production.",
        });
      }
      if (!value.GOOGLE_CLIENT_ID || !value.GOOGLE_CLIENT_SECRET) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["GOOGLE_CLIENT_ID"],
          message: "Google OAuth credentials are required in production.",
        });
      }
      if (value.DEV_AUTH_ENABLED) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["DEV_AUTH_ENABLED"],
          message: "DEV_AUTH_ENABLED must be false in production.",
        });
      }
      if (value.COOKIE_DOMAIN && !/^\.?[a-z0-9.-]+$/i.test(value.COOKIE_DOMAIN)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["COOKIE_DOMAIN"],
          message: "COOKIE_DOMAIN must be a bare domain such as .prashnex.com.",
        });
      }
    }
  });

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const details = parsed.error.issues
    .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
    .join("\n  ");
  // Fail fast with actionable configuration errors, without printing secret values.
  console.error(`Invalid environment configuration:\n  ${details}`);
  throw new Error("Environment validation failed");
}

export const env = parsed.data;

function normalizeOrigin(value: string): string | null {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:" ? url.origin : null;
  } catch {
    return null;
  }
}

/** Exact origins allowed for CORS and absolute post-login redirects. */
export const allowedOrigins: string[] = [
  ...env.WEB_ORIGIN.split(","),
  ...env.ADMIN_ORIGIN.split(","),
]
  .map((origin) => normalizeOrigin(origin.trim()))
  .filter((origin): origin is string => Boolean(origin));
