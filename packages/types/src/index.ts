import { z } from "zod";

/* ─────────────────────────── Shared primitives ─────────────────────────── */

export const localeSchema = z.enum(["en", "ne"]);
export type Locale = z.infer<typeof localeSchema>;

export const difficultySchema = z.enum(["EASY", "MEDIUM", "HARD"]);
export type Difficulty = z.infer<typeof difficultySchema>;

export const examSlugSchema = z
  .string()
  .min(2)
  .max(64)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "lowercase kebab-case");

export const uuidSchema = z.string().uuid();

export const paginationSchema = z.object({
  cursor: z.string().max(200).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
export type Pagination = z.infer<typeof paginationSchema>;

/* ─────────────────────────── Identity / onboarding ─────────────────────── */

export const onboardingSchema = z.object({
  displayName: z.string().trim().min(2).max(80),
  locale: localeSchema,
  examSlugs: z.array(examSlugSchema).max(6).default([]),
  targetExamDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD")
    .nullable()
    .optional(),
  confidence: z.number().int().min(1).max(5).nullable().optional(),
  weeklyGoalMinutes: z.number().int().min(30).max(2400).nullable().optional(),
  startDiagnostic: z.boolean().default(false),
});
export type OnboardingInput = z.infer<typeof onboardingSchema>;

export const updatePreferencesSchema = z.object({
  locale: localeSchema.optional(),
  theme: z.enum(["system", "light", "dark"]).optional(),
  reduceMotion: z.boolean().optional(),
  studyReminders: z.boolean().optional(),
  analyticsConsent: z.boolean().optional(),
});
export type UpdatePreferencesInput = z.infer<typeof updatePreferencesSchema>;

/* ─────────────────────────── Question authoring ────────────────────────── */

export const questionOptionInputSchema = z.object({
  text: z.string().trim().min(1).max(2000),
  isCorrect: z.boolean(),
});

export const questionSourceInputSchema = z.object({
  title: z.string().trim().min(2).max(300),
  url: z.string().url().max(500).optional(),
  publisher: z.string().trim().max(200).optional(),
  year: z.number().int().min(1950).max(2100).optional(),
});

export const createQuestionSchema = z
  .object({
    topicId: uuidSchema,
    subtopicId: uuidSchema.nullable().optional(),
    objectiveId: uuidSchema.nullable().optional(),
    difficulty: difficultySchema,
    stem: z.string().trim().min(10).max(8000),
    explanation: z.string().trim().min(10).max(12000),
    options: z.array(questionOptionInputSchema).min(2).max(6),
    estimatedSeconds: z.number().int().min(5).max(1800).default(60),
    source: questionSourceInputSchema.optional(),
    tags: z.array(z.string().trim().min(1).max(40)).max(12).default([]),
    copyrightStatus: z.enum(["ORIGINAL", "LICENSED", "PUBLIC_DOMAIN", "PERMISSION_GRANTED"]),
    translations: z
      .array(
        z.object({
          locale: localeSchema,
          stem: z.string().trim().min(10).max(8000),
          explanation: z.string().trim().min(10).max(12000),
        }),
      )
      .max(4)
      .default([]),
  })
  .superRefine((value, ctx) => {
    const correct = value.options.filter((option) => option.isCorrect).length;
    if (correct !== 1) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["options"],
        message: "Exactly one option must be marked correct in version 1.",
      });
    }
    if (new Set(value.options.map((option) => option.text.trim())).size !== value.options.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["options"],
        message: "Options must be distinct.",
      });
    }
    const localised = new Set(value.translations.map((translation) => translation.locale));
    if (localised.size !== value.translations.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["translations"],
        message: "Only one translation per locale is allowed.",
      });
    }
  });
export type CreateQuestionInput = z.infer<typeof createQuestionSchema>;

export const questionTransitionSchema = z.object({
  action: z.enum([
    "submit_review",
    "approve",
    "reject",
    "request_revision",
    "publish",
    "unpublish",
    "deprecate",
    "archive",
  ]),
  notes: z.string().trim().max(2000).optional(),
});
export type QuestionTransitionInput = z.infer<typeof questionTransitionSchema>;

export const reportQuestionSchema = z.object({
  reason: z.enum([
    "incorrect_answer",
    "ambiguous_wording",
    "translation_error",
    "outdated_content",
    "copyright_concern",
    "other",
  ]),
  details: z.string().trim().min(10).max(2000),
});
export type ReportQuestionInput = z.infer<typeof reportQuestionSchema>;

/* ─────────────────────────── Practice / attempts ───────────────────────── */

export const practiceModeSchema = z.enum([
  "TOPIC",
  "QUICK",
  "CUSTOM",
  "MOCK",
  "DIAGNOSTIC",
  "MISTAKE_REVIEW",
  "DAILY",
]);
export type PracticeMode = z.infer<typeof practiceModeSchema>;

export const startAttemptSchema = z
  .object({
    mode: practiceModeSchema,
    examSlug: examSlugSchema.optional(),
    topicId: uuidSchema.optional(),
    subtopicIds: z.array(uuidSchema).max(20).default([]),
    templateSlug: examSlugSchema.optional(),
    // Full-length mocks can exceed 100 items (the TOEFL form has 120); mock assembly
    // ignores this value and uses each section's quota, so keep headroom for templates.
    count: z.number().int().min(1).max(200).default(10),
    timeLimitMinutes: z.number().int().min(1).max(300).nullable().optional(),
    difficultyRange: z
      .object({ min: difficultySchema, max: difficultySchema })
      .nullable()
      .optional(),
    mistakesOnly: z.boolean().default(false),
  })
  .superRefine((value, ctx) => {
    if (value.mode === "MOCK" && !value.templateSlug) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["templateSlug"],
        message: "A mock test requires a template.",
      });
    }
    if (value.mode === "TOPIC" && !value.topicId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["topicId"],
        message: "Topic practice requires a topic.",
      });
    }
    if (value.mode === "QUICK" && !value.examSlug) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["examSlug"],
        message: "Quick practice requires an exam.",
      });
    }
  });
export type StartAttemptInput = z.infer<typeof startAttemptSchema>;

export const answerSubmissionSchema = z.object({
  selectedOptionId: uuidSchema.nullable().default(null),
  responseText: z.string().max(20_000).nullable().optional(),
  recordingSeconds: z.number().int().min(0).max(3_600).nullable().optional(),
  markedForReview: z.boolean().default(false),
  confidence: z.number().int().min(1).max(5).nullable().optional(),
  revision: z.number().int().min(0).default(0),
  clientTimestamp: z.string().datetime().optional(),
});
export type AnswerSubmissionInput = z.infer<typeof answerSubmissionSchema>;

export const attemptEventSchema = z.object({
  type: z.enum(["tab_blur", "tab_focus", "disconnect", "reconnect", "fullscreen_exit"]),
  occurredAt: z.string().datetime(),
});
export type AttemptEventInput = z.infer<typeof attemptEventSchema>;

export const submitAttemptSchema = z.object({
  confirm: z.literal(true),
  clientCompletedAt: z.string().datetime().optional(),
});
export type SubmitAttemptInput = z.infer<typeof submitAttemptSchema>;

/** ETS rubric score (0–5) for a TOEFL speaking or writing open response. */
export const openSelfScoreSchema = z.object({
  score: z.number().int().min(0).max(5),
});
export type OpenSelfScoreInput = z.infer<typeof openSelfScoreSchema>;

/* ─────────────────────────── Saved questions ───────────────────────────── */

export const personalNoteSchema = z.object({
  body: z.string().trim().min(1, "Write a note first.").max(4000),
});
export type PersonalNoteInput = z.infer<typeof personalNoteSchema>;

/* ─────────────────────────── Support ───────────────────────────────────── */

export const supportRequestSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().email().max(254),
  category: z.enum(["account", "content", "technical", "payment", "other"]),
  message: z.string().trim().min(20).max(5000),
});
export type SupportRequestInput = z.infer<typeof supportRequestSchema>;

/* ─────────────────────────── API envelope ─────────────────────────────── */

export interface ProblemDetails {
  type: string;
  title: string;
  status: number;
  detail?: string;
  requestId?: string;
  errors?: Record<string, string[]>;
}

export interface ExamSummary {
  id: string;
  slug: string;
  name: string;
  nameNe: string | null;
  tagline: string | null;
  description: string | null;
  questionCount: number;
  topicCount: number;
  languages: string[];
}

export interface TopicSummary {
  id: string;
  slug: string;
  name: string;
  nameNe: string | null;
  sectionName: string | null;
  subjectName: string | null;
  questionCount: number;
}

export * from "./rbac";
