import { BadRequestException, Injectable } from "@nestjs/common";
import { randomUUID } from "node:crypto";
import type { Difficulty, Locale, Prisma } from "@prisma/client";
import { PrismaService } from "../../infra/prisma.service";
import { AuditService } from "../../common/audit.service";
import type { RequestWithContext, SessionUser } from "../../common/request-types";
import { parseCsv, toRecords } from "./csv";

const REQUIRED_COLUMNS = [
  "topic",
  "stem",
  "option_a",
  "option_b",
  "option_c",
  "option_d",
  "correct",
  "explanation",
  "difficulty",
] as const;

const MAX_ROWS = 2_000;
const OPTION_LETTERS = ["A", "B", "C", "D"] as const;
const DIFFICULTIES = new Set(["EASY", "MEDIUM", "HARD"]);

export interface ImportRowError {
  row: number;
  field: string;
  message: string;
}

export interface ImportCandidate {
  row: number;
  topicId: string;
  topicName: string;
  subtopicId: string | null;
  difficulty: Difficulty;
  stem: string;
  explanation: string;
  estimatedSeconds: number;
  language: Locale;
  options: string[];
  correctIndex: number;
  translations: Array<{ locale: Locale; stem: string; explanation: string }>;
  source: {
    title: string;
    url: string | null;
    publisher: string | null;
    year: number | null;
  } | null;
  tags: string[];
}

export interface ImportRequest {
  fileName: string;
  csv: string;
  examSlug?: string;
}

export interface ImportDuplicate {
  row: number;
  reason: "batch" | "existing";
  message: string;
}

/**
 * Folds case, punctuation and spacing so "Which  province contains Everest?" and
 * "which province contains everest" count as the same question.
 */
export function normalizeStem(stem: string): string {
  return stem
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\p{P}\p{S}]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Flags candidates that repeat an earlier row in the same file. */
export function findBatchDuplicates<T extends { row: number; topicId: string; stem: string }>(
  candidates: T[],
): { duplicates: ImportDuplicate[]; unique: T[] } {
  const seen = new Map<string, number>();
  const duplicates: ImportDuplicate[] = [];
  const unique: T[] = [];

  for (const candidate of candidates) {
    const key = `${candidate.topicId}|${normalizeStem(candidate.stem)}`;
    const firstRow = seen.get(key);
    if (firstRow !== undefined) {
      duplicates.push({
        row: candidate.row,
        reason: "batch",
        message: `Same question as row ${firstRow} in this file.`,
      });
      continue;
    }
    seen.set(key, candidate.row);
    unique.push(candidate);
  }

  return { duplicates, unique };
}

function text(values: Record<string, string>, key: string): string {
  return (values[key] ?? "").trim();
}

/** Validates one CSV record. Exported so the rules can be tested without a database. */
export function validateImportRecord(
  values: Record<string, string>,
  topic: { id: string; name: string; subtopicId: string | null },
): { candidate: ImportCandidate | null; errors: Array<{ field: string; message: string }> } {
  const errors: Array<{ field: string; message: string }> = [];

  const stem = text(values, "stem");
  if (stem.length < 10) errors.push({ field: "stem", message: "Question stem is too short." });
  if (stem.length > 5_000) errors.push({ field: "stem", message: "Question stem is too long." });

  const explanation = text(values, "explanation");
  if (explanation.length < 10) {
    errors.push({ field: "explanation", message: "Explanation is too short." });
  }

  const options = [
    text(values, "option_a"),
    text(values, "option_b"),
    text(values, "option_c"),
    text(values, "option_d"),
  ];
  options.forEach((option, index) => {
    if (!option) {
      errors.push({
        field: `option_${OPTION_LETTERS[index].toLowerCase()}`,
        message: "Every option needs text.",
      });
    }
  });
  if (new Set(options.filter(Boolean)).size < 2) {
    errors.push({
      field: "options",
      message: "Options must contain at least two distinct answers.",
    });
  }

  const correct = text(values, "correct").toUpperCase();
  const correctIndex = OPTION_LETTERS.indexOf(correct as (typeof OPTION_LETTERS)[number]);
  if (correctIndex === -1) {
    errors.push({ field: "correct", message: "Correct answer must be A, B, C or D." });
  } else if (!options[correctIndex]) {
    errors.push({ field: "correct", message: "The correct answer points at an empty option." });
  }

  const difficultyValue = text(values, "difficulty").toUpperCase();
  if (!DIFFICULTIES.has(difficultyValue)) {
    errors.push({ field: "difficulty", message: "Difficulty must be EASY, MEDIUM or HARD." });
  }

  const languageValue = (text(values, "language") || "en").toLowerCase();
  if (languageValue !== "en" && languageValue !== "ne") {
    errors.push({ field: "language", message: "Language must be en or ne." });
  }
  const language = languageValue as Locale;

  const translationStem = text(values, "translation_stem");
  const translationExplanation = text(values, "translation_explanation");
  const translations: ImportCandidate["translations"] = [];
  if (translationStem || translationExplanation) {
    if (!translationStem || !translationExplanation) {
      errors.push({
        field: "translation",
        message: "Provide both translation_stem and translation_explanation, or neither.",
      });
    } else {
      translations.push({
        locale: language === "en" ? "ne" : "en",
        stem: translationStem,
        explanation: translationExplanation,
      });
    }
  }

  const secondsValue = text(values, "estimated_seconds");
  let estimatedSeconds = 60;
  if (secondsValue) {
    const parsed = Number(secondsValue);
    if (!Number.isInteger(parsed) || parsed < 15 || parsed > 600) {
      errors.push({ field: "estimated_seconds", message: "Use 15–600 seconds." });
    } else {
      estimatedSeconds = parsed;
    }
  }

  const sourceTitle = text(values, "source_title");
  const sourceUrl = text(values, "source_url");
  const sourcePublisher = text(values, "source_publisher");
  const sourceYearValue = text(values, "source_year");
  let sourceYear: number | null = null;
  if (sourceYearValue) {
    const parsed = Number(sourceYearValue);
    if (!Number.isInteger(parsed) || parsed < 1900 || parsed > 2100) {
      errors.push({ field: "source_year", message: "Use a four-digit year." });
    } else {
      sourceYear = parsed;
    }
  }
  if (sourceUrl && !/^https?:\/\//i.test(sourceUrl)) {
    errors.push({
      field: "source_url",
      message: "Source URL must start with http:// or https://.",
    });
  }
  const source = sourceTitle
    ? {
        title: sourceTitle.slice(0, 300),
        url: sourceUrl ? sourceUrl.slice(0, 500) : null,
        publisher: sourcePublisher ? sourcePublisher.slice(0, 200) : null,
        year: sourceYear,
      }
    : null;

  const tags = text(values, "tags")
    .split(/[;|]/)
    .map((tag) => tag.trim())
    .filter(Boolean)
    .slice(0, 10);

  if (errors.length > 0) return { candidate: null, errors };

  return {
    candidate: {
      row: 0,
      topicId: topic.id,
      topicName: topic.name,
      subtopicId: topic.subtopicId,
      difficulty: difficultyValue as Difficulty,
      stem,
      explanation,
      estimatedSeconds,
      language,
      options,
      correctIndex,
      translations,
      source,
      tags,
    },
    errors,
  };
}

@Injectable()
export class ImportsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  private async prepare(input: ImportRequest) {
    const rows = parseCsv(input.csv);
    if (rows.length < 2) {
      throw new BadRequestException("The CSV needs a header row and at least one question.");
    }

    const headers = rows[0].map((header) =>
      header
        .trim()
        .toLowerCase()
        .replace(/[\s-]+/g, "_"),
    );
    const missing = REQUIRED_COLUMNS.filter((column) => !headers.includes(column));
    if (missing.length > 0) {
      throw new BadRequestException(`Missing required columns: ${missing.join(", ")}.`);
    }

    const records = toRecords(rows);
    if (records.length > MAX_ROWS) {
      throw new BadRequestException(
        `Import at most ${MAX_ROWS} rows at a time; split larger files into batches.`,
      );
    }

    const keys = new Set(records.map((record) => text(record.values, "topic")).filter(Boolean));
    const slugs = [...keys].map((key) => (key.includes(":") ? (key.split(":").pop() ?? key) : key));
    const topics = await this.prisma.topic.findMany({
      where: { isActive: true, slug: { in: slugs } },
      include: {
        subtopics: { where: { isActive: true }, select: { id: true, slug: true } },
        section: {
          include: {
            subject: {
              include: {
                syllabusVersion: { include: { exam: { select: { slug: true } } } },
              },
            },
          },
        },
      },
    });

    const byKey = new Map<string, (typeof topics)[number]>();
    const bySlug = new Map<string, Array<(typeof topics)[number]>>();
    for (const topic of topics) {
      const examSlug = topic.section.subject.syllabusVersion.exam.slug;
      byKey.set(`${examSlug}:${topic.slug}`, topic);
      const existing = bySlug.get(topic.slug) ?? [];
      existing.push(topic);
      bySlug.set(topic.slug, existing);
    }

    const errors: ImportRowError[] = [];
    const candidates: ImportCandidate[] = [];

    for (const record of records) {
      const key = text(record.values, "topic");
      if (!key) {
        errors.push({ row: record.line, field: "topic", message: "Topic is required." });
        continue;
      }

      let topic = byKey.get(key);
      if (!topic && !key.includes(":")) {
        const matches = (bySlug.get(key) ?? []).filter(
          (entry) =>
            !input.examSlug || entry.section.subject.syllabusVersion.exam.slug === input.examSlug,
        );
        if (matches.length > 1) {
          errors.push({
            row: record.line,
            field: "topic",
            message: "Topic slug exists in multiple exams; use examSlug:topicSlug.",
          });
          continue;
        }
        topic = matches[0];
      }
      if (!topic) {
        errors.push({
          row: record.line,
          field: "topic",
          message: `Unknown topic "${key}".`,
        });
        continue;
      }

      const subtopicSlug = text(record.values, "subtopic");
      const subtopic = subtopicSlug
        ? topic.subtopics.find((entry) => entry.slug === subtopicSlug)
        : null;
      if (subtopicSlug && !subtopic) {
        errors.push({
          row: record.line,
          field: "subtopic",
          message: `Unknown subtopic "${subtopicSlug}" for this topic.`,
        });
        continue;
      }

      const result = validateImportRecord(record.values, {
        id: topic.id,
        name: topic.name,
        subtopicId: subtopic?.id ?? null,
      });
      for (const error of result.errors) {
        errors.push({ row: record.line, ...error });
      }
      if (result.candidate) {
        candidates.push({ ...result.candidate, row: record.line });
      }
    }

    const { duplicates, unique } = findBatchDuplicates(candidates);
    const existing = await this.findExistingDuplicates(unique);

    return {
      totalRows: records.length,
      candidates: unique.filter((candidate) => !existing.has(candidate.row)),
      errors,
      duplicates: [...duplicates, ...unique.flatMap((candidate) => {
        const match = existing.get(candidate.row);
        return match
          ? [
              {
                row: candidate.row,
                reason: "existing" as const,
                message: `Already in the question bank (${match}).`,
              },
            ]
          : [];
      })],
    };
  }

  /** Matches candidate stems against questions already stored for the same topic. */
  private async findExistingDuplicates(
    candidates: ImportCandidate[],
  ): Promise<Map<number, string>> {
    const matches = new Map<number, string>();
    if (candidates.length === 0) return matches;

    const byTopic = new Map<string, ImportCandidate[]>();
    for (const candidate of candidates) {
      const list = byTopic.get(candidate.topicId) ?? [];
      list.push(candidate);
      byTopic.set(candidate.topicId, list);
    }

    for (const [topicId, rows] of byTopic) {
      const existing = await this.prisma.question.findMany({
        where: { topicId, stem: { in: rows.map((row) => row.stem), mode: "insensitive" } },
        select: { publicId: true, stem: true },
      });
      if (existing.length === 0) continue;

      const byStem = new Map<string, string>();
      for (const question of existing) {
        byStem.set(normalizeStem(question.stem), question.publicId);
      }
      for (const row of rows) {
        const match = byStem.get(normalizeStem(row.stem));
        if (match) matches.set(row.row, match);
      }
    }

    return matches;
  }

  async preview(input: ImportRequest) {
    const { totalRows, candidates, errors, duplicates } = await this.prepare(input);
    return {
      dryRun: true as const,
      totalRows,
      validRows: candidates.length,
      invalidRows: errors.length > 0 ? new Set(errors.map((error) => error.row)).size : 0,
      duplicateRows: duplicates.length,
      duplicates: duplicates.slice(0, 100),
      errors: errors.slice(0, 100),
      preview: candidates.slice(0, 5).map((candidate) => ({
        row: candidate.row,
        topic: candidate.topicName,
        stem: candidate.stem.slice(0, 160),
        difficulty: candidate.difficulty,
        correct: OPTION_LETTERS[candidate.correctIndex],
      })),
    };
  }

  async commit(user: SessionUser, input: ImportRequest, request: RequestWithContext) {
    const { totalRows, candidates, errors, duplicates } = await this.prepare(input);
    if (candidates.length === 0) {
      throw new BadRequestException(
        "No valid rows to import. Fix the errors and duplicates, then preview again.",
      );
    }
    const invalidRows = new Set(errors.map((error) => error.row)).size + duplicates.length;

    const exam = input.examSlug
      ? await this.prisma.exam.findFirst({ where: { slug: input.examSlug }, select: { id: true } })
      : null;

    const job = await this.prisma.contentImportJob.create({
      data: {
        createdById: user.id,
        examId: exam?.id ?? null,
        status: "IMPORTING",
        fileName: input.fileName.slice(0, 255),
        totalRows,
        validRows: candidates.length,
        invalidRows,
        errorReport: {
          errors: errors.slice(0, 100),
          duplicates: duplicates.slice(0, 100),
        } as unknown as Prisma.InputJsonValue,
        startedAt: new Date(),
      },
    });

    try {
      await this.prisma.$transaction(
        async (tx) => {
          for (const candidate of candidates) {
            const publicId = `PX-${randomUUID().replace(/-/g, "").slice(0, 10).toUpperCase()}`;
            const source = candidate.source
              ? await tx.questionSource.create({ data: candidate.source })
              : null;

            const created = await tx.question.create({
              data: {
                publicId,
                topicId: candidate.topicId,
                subtopicId: candidate.subtopicId,
                authorId: user.id,
                status: "DRAFT",
                kind: "MCQ",
                difficulty: candidate.difficulty,
                stem: candidate.stem,
                explanation: candidate.explanation,
                estimatedSeconds: candidate.estimatedSeconds,
                copyrightStatus: "ORIGINAL",
                sourceId: source?.id ?? null,
                options: {
                  create: candidate.options.map((option, index) => ({
                    text: option,
                    isCorrect: index === candidate.correctIndex,
                    sortOrder: index,
                  })),
                },
                translations: {
                  create: candidate.translations,
                },
                tags: {
                  create: candidate.tags.map((tag) => {
                    const slug = tag.toLowerCase().replace(/\s+/g, "-");
                    return {
                      tag: { connectOrCreate: { where: { slug }, create: { slug, name: tag } } },
                    };
                  }),
                },
              },
              include: { options: true },
            });

            const correct = created.options.find((option) => option.isCorrect);
            if (!correct) throw new Error(`Row ${candidate.row}: no correct option was created.`);

            await tx.question.update({
              where: { id: created.id },
              data: { correctOptionId: correct.id },
            });

            await tx.questionVersion.create({
              data: {
                questionId: created.id,
                version: 1,
                createdById: user.id,
                snapshot: {
                  stem: candidate.stem,
                  explanation: candidate.explanation,
                  options: candidate.options,
                  difficulty: candidate.difficulty,
                  language: candidate.language,
                  translations: candidate.translations,
                  source: candidate.source,
                  importJobId: job.id,
                  sourceRow: candidate.row,
                },
              },
            });
          }
        },
        { timeout: 120_000, maxWait: 10_000 },
      );
    } catch (caught) {
      await this.prisma.contentImportJob.update({
        where: { id: job.id },
        data: {
          status: "FAILED",
          finishedAt: new Date(),
          errorReport: {
            errors: errors.slice(0, 100),
            duplicates: duplicates.slice(0, 100),
            failure: caught instanceof Error ? caught.message : "Unknown import failure.",
          } as unknown as Prisma.InputJsonValue,
        },
      });
      throw caught;
    }

    await this.prisma.contentImportJob.update({
      where: { id: job.id },
      data: { status: "COMPLETED", finishedAt: new Date() },
    });

    await this.audit.record(
      {
        actorId: user.id,
        actorRole: user.roles[0] ?? "CONTRIBUTOR",
        action: "question.imported",
        targetType: "ContentImportJob",
        targetId: job.id,
        after: {
          fileName: input.fileName,
          validRows: candidates.length,
          invalidRows: job.invalidRows,
          duplicateRows: duplicates.length,
        },
      },
      request,
    );

    return {
      jobId: job.id,
      status: "COMPLETED" as const,
      totalRows,
      validRows: candidates.length,
      invalidRows: job.invalidRows,
      duplicateRows: duplicates.length,
      duplicates: duplicates.slice(0, 100),
      errors: errors.slice(0, 100),
    };
  }

  async list() {
    const jobs = await this.prisma.contentImportJob.findMany({
      orderBy: { createdAt: "desc" },
      take: 20,
      select: {
        id: true,
        fileName: true,
        status: true,
        totalRows: true,
        validRows: true,
        invalidRows: true,
        createdAt: true,
        finishedAt: true,
      },
    });
    return { jobs };
  }
}
