import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import {
  assembleQuestions,
  combineToeflSections,
  computePercentile,
  scheduleReview,
  scoreAttempt,
  scoreToeflRawSection,
  scoreToeflReceptiveSection,
  scoreToeflSpeaking,
  scoreToeflWriting,
  updateMastery,
  validateToeflReport,
  type MasteryState,
  type PoolQuestion,
  type ScoredQuestion,
  type ToeflScoreReport,
  type ToeflSectionKey,
  type ToeflSectionResult,
} from "@prashnex/content-engine";
import type {
  AnswerSubmissionInput,
  AttemptEventInput,
  OpenSelfScoreInput,
  StartAttemptInput,
  SubmitAttemptInput,
} from "@prashnex/types";
import type { AttemptMode } from "@prisma/client";
import { PrismaService } from "../../infra/prisma.service";
import { DAILY_CHALLENGE_FLAG, FeatureFlagsService } from "../../common/feature-flags.service";
import {
  QUESTION_ASSET_DELIVERY_TTL_SECONDS,
  SupabaseStorageService,
} from "../../infra/supabase-storage.service";
import type { SessionUser } from "../../common/request-types";

interface SelectedQuestion {
  questionId: string;
  sectionId: string | null;
  version: number;
}

export interface TopicBreakdownEntry {
  topicId: string;
  topicName: string | null;
  total: number;
  correct: number;
  incorrect: number;
  skipped: number;
  accuracy: number;
  score: number;
  maxScore: number;
}

export interface ToeflOpenTaskReport {
  attemptQuestionId: string;
  kind: "SPEAKING" | "WRITING";
  label: string;
  selfScore: number | null;
  maxScore: number;
}

export interface ToeflSectionReport {
  key: ToeflSectionKey;
  label: string;
  status: "scored" | "pending_review";
  band: number | null;
  cefr: string | null;
  legacyScaled: number | null;
  raw: number | null;
  maxRaw: number;
  correct: number | null;
  total: number | null;
  openTasks: ToeflOpenTaskReport[];
}

export interface ToeflScoreReportDto {
  scale: string;
  step: number;
  standard: string;
  validated: boolean;
  validationIssues: string[];
  sections: ToeflSectionReport[];
  overall: {
    status: "scored" | "pending_review";
    band: number | null;
    cefr: string | null;
    average: number | null;
    comparable120: number | null;
    legacyMin: number | null;
    legacyMax: number | null;
  };
}

const QUESTION_GRACE_MS = 5_000;

@Injectable()
export class AttemptsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: SupabaseStorageService,
    private readonly flags: FeatureFlagsService,
  ) {}

  /* ───────────────────────────── Start ───────────────────────────── */

  private startOfUtcDay(now = new Date()): Date {
    return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  }

  /** Today's daily challenge for this learner, creating it on first request. */
  async startDaily(user: SessionUser) {
    return this.start(user, {
      mode: "DAILY",
      subtopicIds: [],
      count: 10,
      mistakesOnly: false,
    });
  }

  private async existingDailyAttempt(userId: string): Promise<string | null> {
    const attempt = await this.prisma.testAttempt.findFirst({
      where: { userId, mode: "DAILY", startedAt: { gte: this.startOfUtcDay() } },
      orderBy: { startedAt: "desc" },
      select: { id: true },
    });
    return attempt?.id ?? null;
  }

  async start(user: SessionUser, input: StartAttemptInput) {
    if (input.mode === "DAILY") {
      if (!(await this.flags.isEnabled(DAILY_CHALLENGE_FLAG, user))) {
        throw new NotFoundException("The daily challenge is not available yet.");
      }
      const existing = await this.existingDailyAttempt(user.id);
      if (existing) return this.getAttempt(user, existing);
    }

    const template = input.mode === "MOCK" ? await this.loadTemplate(input.templateSlug) : null;

    let selected: SelectedQuestion[] = [];
    let expiresAt: Date | null = null;
    let integrityEnabled = false;

    if (template) {
      const sections = template.sections;
      if (sections.length === 0) throw new BadRequestException("This test has no sections yet.");
      const seen = await this.seenQuestions(user.id);
      let positionSeed = 1;

      for (const section of sections) {
        // Fixed-form sections (numbered practice sets) pin their own questions; other
        // sections draw from the topic pool by quota.
        const pool =
          section.questionIds.length > 0
            ? await this.poolForQuestionIds(section.questionIds, seen)
            : await this.poolForTopics(section.topicIds, seen);
        if (section.questionIds.length > 0 && pool.length < section.questionCount) {
          throw new BadRequestException(
            "This test is temporarily unavailable because some of its questions are no longer published.",
          );
        }
        const assembled = assembleQuestions(pool, {
          count: section.questionCount,
          seed: positionSeed++,
          preferUnseen: true,
        });
        for (const question of assembled.questions) {
          const source = pool.find((entry) => entry.id === question.id);
          selected.push({
            questionId: question.id,
            sectionId: section.id,
            version: source?.version ?? 1,
          });
        }
      }

      if (selected.length === 0) {
        throw new BadRequestException(
          "No published questions match this test yet. Please try another practice mode.",
        );
      }

      const sectionDurations = sections.map((section) => section.durationMinutes);
      const totalSectionDuration = sectionDurations.every((value) => value !== null)
        ? sectionDurations.reduce((sum, value) => sum + (value ?? 0), 0)
        : null;
      const durationMinutes = totalSectionDuration ?? template.durationMinutes;
      expiresAt = new Date(Date.now() + durationMinutes * 60_000);
      integrityEnabled = template.proctoringSignals;
    } else {
      selected = await this.selectPracticeQuestions(user, input);
      if (selected.length === 0) {
        throw new BadRequestException(
          "Not enough published questions for this selection yet. Try a broader topic.",
        );
      }
      if (input.timeLimitMinutes) {
        expiresAt = new Date(Date.now() + input.timeLimitMinutes * 60_000);
      }
    }

    const attempt = await this.prisma.$transaction(async (tx) => {
      const created = await tx.testAttempt.create({
        data: {
          userId: user.id,
          templateId: template?.id ?? null,
          mode: input.mode as AttemptMode,
          seed: Math.floor(Math.random() * 2_147_483_647),
          integrityEnabled,
          totalQuestions: selected.length,
          expiresAt,
          questions: {
            create: selected.map((question, index) => ({
              questionId: question.questionId,
              sectionId: question.sectionId,
              position: index,
              questionVersion: question.version,
            })),
          },
        },
      });

      await tx.question.updateMany({
        where: { id: { in: selected.map((question) => question.questionId) } },
        data: { exposureCount: { increment: 1 } },
      });

      return created;
    });

    await this.prisma.activityEvent.create({
      data: {
        userId: user.id,
        name: "practice_started",
        locale: user.locale,
        consentBasis: "contract",
        properties: { attemptId: attempt.id, mode: input.mode, questions: selected.length },
      },
    });

    return this.getAttempt(user, attempt.id);
  }

  private async loadTemplate(slug: string | undefined) {
    if (!slug) throw new BadRequestException("A mock test requires a template.");
    const template = await this.prisma.testTemplate.findFirst({
      where: { slug, isActive: true },
      include: { sections: { orderBy: { sortOrder: "asc" } } },
    });
    if (!template) throw new NotFoundException("Test template not found.");
    return template;
  }

  private async seenQuestions(userId: string): Promise<Map<string, number | null>> {
    const rows = await this.prisma.attemptQuestion.groupBy({
      by: ["questionId"],
      where: { attempt: { userId } },
      _max: { createdAt: true },
    });
    return new Map(rows.map((row) => [row.questionId, row._max.createdAt?.getTime() ?? null]));
  }

  private async poolForQuestionIds(
    questionIds: readonly string[],
    seen: Map<string, number | null>,
  ): Promise<Array<PoolQuestion & { version: number }>> {
    const questions = await this.prisma.question.findMany({
      where: { id: { in: [...questionIds] }, status: "PUBLISHED", deletedAt: null },
      select: { id: true, topicId: true, difficulty: true, version: true },
    });
    return questions.map((question) => ({
      id: question.id,
      topicId: question.topicId,
      difficulty: question.difficulty,
      version: question.version,
      seenAt: seen.get(question.id) ?? null,
    }));
  }

  private async poolForTopics(
    topicIds: readonly string[],
    seen: Map<string, number | null>,
    extraWhere: Record<string, unknown> = {},
  ): Promise<Array<PoolQuestion & { version: number }>> {
    if (topicIds.length === 0) return [];
    const questions = await this.prisma.question.findMany({
      where: {
        topicId: { in: [...topicIds] },
        status: "PUBLISHED",
        deletedAt: null,
        ...extraWhere,
      },
      select: { id: true, topicId: true, difficulty: true, version: true },
    });
    return questions.map((question) => ({
      id: question.id,
      topicId: question.topicId,
      difficulty: question.difficulty,
      version: question.version,
      seenAt: seen.get(question.id) ?? null,
    }));
  }

  private async primaryExamSlug(userId: string): Promise<string | null> {
    const userExam = await this.prisma.userExam.findFirst({
      where: { userId, isPrimary: true },
      include: { exam: { select: { slug: true } } },
    });
    return userExam?.exam.slug ?? null;
  }

  private async examTopicIds(examSlug: string): Promise<{ examId: string; topicIds: string[] }> {
    const exam = await this.prisma.exam.findFirst({
      where: { slug: examSlug, isActive: true },
      include: {
        versions: {
          where: { isActive: true },
          include: {
            subjects: {
              include: {
                sections: {
                  include: { topics: { where: { isActive: true }, select: { id: true } } },
                },
              },
            },
          },
        },
      },
    });
    if (!exam) throw new NotFoundException("Exam not found.");
    const topicIds = exam.versions.flatMap((version) =>
      version.subjects.flatMap((subject) =>
        subject.sections.flatMap((section) => section.topics.map((topic) => topic.id)),
      ),
    );
    return { examId: exam.id, topicIds };
  }

  private async selectPracticeQuestions(
    user: SessionUser,
    input: StartAttemptInput,
  ): Promise<SelectedQuestion[]> {
    const seen = await this.seenQuestions(user.id);
    const difficultyRange = input.difficultyRange ?? null;

    if (input.mode === "MISTAKE_REVIEW") {
      const mistakes = await this.mistakeQuestionIds(user.id);
      if (mistakes.length === 0) {
        throw new BadRequestException("You have no mistakes to review yet. Keep practising!");
      }
      const pool = await this.poolForTopics(await this.topicsForQuestions(mistakes), seen);
      const restriction = pool.filter((question) => mistakes.includes(question.id));
      const assembled = assembleQuestions(restriction, {
        count: Math.min(input.count, restriction.length),
        difficultyRange,
        seed: Date.now() % 100_000,
        preferUnseen: false,
      });
      return this.toSelected(assembled.questions, pool);
    }

    let topicIds: string[];
    if (input.topicId) {
      topicIds = [input.topicId];
    } else {
      const examSlug = input.examSlug ?? (await this.primaryExamSlug(user.id));
      if (!examSlug) throw new BadRequestException("Select an exam first.");
      topicIds = (await this.examTopicIds(examSlug)).topicIds;
    }

    const pool = await this.poolForTopics(topicIds, seen);

    if (input.mode === "DAILY") {
      // Same date, same questions for everyone on the same exam. Sorting keeps the
      // pool order stable so the seeded draw is reproducible across requests.
      const date = new Date().toISOString().slice(0, 10);
      const seed = [...date].reduce((hash, char) => (hash * 31 + char.charCodeAt(0)) % 100_000, 7);
      const stablePool = [...pool].sort((a, b) => a.id.localeCompare(b.id));
      const assembled = assembleQuestions(stablePool, {
        count: input.count,
        seed,
        preferUnseen: false,
      });
      return this.toSelected(assembled.questions, pool);
    }

    if (input.mode === "DIAGNOSTIC") {
      const quotas: Record<string, number> = {};
      const uniqueTopics = [...new Set(pool.map((question) => question.topicId))];
      const perTopic = Math.max(1, Math.floor(input.count / Math.max(1, uniqueTopics.length)));
      for (const topicId of uniqueTopics) quotas[topicId] = perTopic;
      const assembled = assembleQuestions(pool, {
        count: input.count,
        blueprint: { topicQuotas: quotas },
        seed: Date.now() % 100_000,
        preferUnseen: true,
      });
      return this.toSelected(assembled.questions, pool);
    }

    if (input.mistakesOnly) {
      const mistakes = await this.mistakeQuestionIds(user.id);
      const restriction = pool.filter((question) => mistakes.includes(question.id));
      const assembled = assembleQuestions(restriction, {
        count: Math.min(input.count, restriction.length),
        difficultyRange,
        seed: Date.now() % 100_000,
        preferUnseen: false,
      });
      return this.toSelected(assembled.questions, pool);
    }

    const assembled = assembleQuestions(pool, {
      count: input.count,
      difficultyRange,
      seed: Date.now() % 100_000,
      preferUnseen: true,
    });

    return this.toSelected(assembled.questions, pool);
  }

  private toSelected(
    questions: readonly PoolQuestion[],
    pool: ReadonlyArray<PoolQuestion & { version: number }>,
  ): SelectedQuestion[] {
    const versions = new Map(pool.map((question) => [question.id, question.version]));
    return questions.map((question) => ({
      questionId: question.id,
      sectionId: null,
      version: versions.get(question.id) ?? 1,
    }));
  }

  private async mistakeQuestionIds(userId: string): Promise<string[]> {
    const rows = await this.prisma.attemptQuestion.findMany({
      where: { attempt: { userId, status: "SUBMITTED" } },
      orderBy: { attempt: { submittedAt: "desc" } },
      take: 500,
      include: {
        answer: true,
        question: { select: { correctOptionId: true } },
      },
    });
    const ids = new Set<string>();
    for (const row of rows) {
      if (
        !row.answer ||
        row.answer.selectedOptionId === null ||
        row.answer.selectedOptionId !== row.question.correctOptionId
      ) {
        ids.add(row.questionId);
      }
    }
    return [...ids];
  }

  private async topicsForQuestions(questionIds: string[]): Promise<string[]> {
    if (questionIds.length === 0) return [];
    const questions = await this.prisma.question.findMany({
      where: { id: { in: questionIds } },
      select: { topicId: true },
    });
    return [...new Set(questions.map((question) => question.topicId))];
  }

  /* ───────────────────────────── Run ───────────────────────────── */

  async getAttempt(user: SessionUser, attemptId: string) {
    let attempt = await this.loadAttempt(attemptId, user.id);

    if (
      attempt.status === "IN_PROGRESS" &&
      attempt.expiresAt &&
      attempt.expiresAt.getTime() < Date.now()
    ) {
      await this.finalize(user, attemptId, true);
      attempt = await this.loadAttempt(attemptId, user.id);
    }

    const preference = await this.prisma.userPreference.findUnique({
      where: { userId: user.id },
      select: { locale: true },
    });
    const locale = preference?.locale ?? "en";
    const assetUrls = await this.storage.signedUrls(
      attempt.questions.flatMap((entry) => entry.question.assets.map((asset) => asset.storageKey)),
      QUESTION_ASSET_DELIVERY_TTL_SECONDS,
    );
    const questionIds = attempt.questions.map((entry) => entry.question.id);
    const [bookmarkRows, noteRows] = await Promise.all([
      this.prisma.bookmark.findMany({
        where: { userId: user.id, questionId: { in: questionIds } },
        select: { questionId: true },
      }),
      this.prisma.personalNote.findMany({
        where: { userId: user.id, questionId: { in: questionIds } },
        select: { questionId: true, body: true },
      }),
    ]);
    const bookmarked = new Set(bookmarkRows.map((row) => row.questionId));
    const notes = new Map(noteRows.map((row) => [row.questionId, row.body]));

    return {
      id: attempt.id,
      mode: attempt.mode,
      status: attempt.status,
      startedAt: attempt.startedAt,
      expiresAt: attempt.expiresAt,
      submittedAt: attempt.submittedAt,
      totalQuestions: attempt.totalQuestions,
      integrityEnabled: attempt.integrityEnabled,
      template: attempt.template
        ? {
            slug: attempt.template.slug,
            name: attempt.template.name,
            durationMinutes: attempt.template.durationMinutes,
            releasePolicy: attempt.template.releasePolicy,
            allowResume: attempt.template.allowResume,
          }
        : null,
      sections: (attempt.template?.sections ?? []).map((section) => ({
        id: section.id,
        name: section.name,
        instructions: section.instructions,
        sortOrder: section.sortOrder,
        durationMinutes: section.durationMinutes,
        questionCount: section.questionCount,
      })),
      questions: attempt.questions.map((entry) => {
        const translation =
          entry.question.translations.find((item) => item.locale === locale) ??
          entry.question.translations.find((item) => item.locale === "en");
        return {
          attemptQuestionId: entry.id,
          position: entry.position,
          sectionId: entry.sectionId,
          questionId: entry.question.id,
          publicId: entry.question.publicId,
          stem: translation?.stem ?? entry.question.stem,
          language: translation?.locale ?? "en",
          difficulty: entry.question.difficulty,
          kind: entry.question.kind,
          prepSeconds: entry.question.prepSeconds,
          responseSeconds: entry.question.responseSeconds,
          wordLimit: entry.question.wordLimit,
          topic: {
            id: entry.question.topic.id,
            name: entry.question.topic.name,
            nameNe: entry.question.topic.nameNe,
          },
          options: entry.question.options.map((option) => ({
            id: option.id,
            text: option.text,
            sortOrder: option.sortOrder,
          })),
          assets: entry.question.assets
            .map((asset) => ({
              id: asset.id,
              url: assetUrls.get(asset.storageKey) ?? null,
              altText: asset.altText,
              width: asset.width,
              height: asset.height,
            }))
            .filter((asset) => asset.url !== null),
          selectedOptionId: entry.answer?.selectedOptionId ?? null,
          responseText: entry.answer?.responseText ?? null,
          recordingSeconds: entry.answer?.recordingSeconds ?? null,
          markedForReview: entry.answer?.markedForReview ?? false,
          confidence: entry.answer?.confidence ?? null,
          revision: entry.answer?.revision ?? 0,
          bookmarked: bookmarked.has(entry.question.id),
          note: notes.get(entry.question.id) ?? null,
        };
      }),
    };
  }

  private async loadAttempt(attemptId: string, userId: string) {
    const attempt = await this.prisma.testAttempt.findFirst({
      where: { id: attemptId, userId },
      include: {
        template: { include: { sections: { orderBy: { sortOrder: "asc" } } } },
        questions: {
          orderBy: { position: "asc" },
          include: {
            answer: true,
            question: {
              include: {
                options: { orderBy: { sortOrder: "asc" } },
                translations: true,
                assets: true,
                topic: { select: { id: true, name: true, nameNe: true } },
              },
            },
          },
        },
      },
    });
    if (!attempt) throw new NotFoundException("Attempt not found.");
    return attempt;
  }

  async saveAnswer(
    user: SessionUser,
    attemptId: string,
    attemptQuestionId: string,
    input: AnswerSubmissionInput,
  ) {
    const attempt = await this.prisma.testAttempt.findFirst({
      where: { id: attemptId, userId: user.id },
      select: { id: true, status: true, expiresAt: true },
    });
    if (!attempt) throw new NotFoundException("Attempt not found.");
    if (attempt.status !== "IN_PROGRESS") {
      throw new ConflictException("This attempt has already been submitted.");
    }
    if (attempt.expiresAt && attempt.expiresAt.getTime() < Date.now() - QUESTION_GRACE_MS) {
      await this.finalize(user, attemptId, true);
      throw new ConflictException("Time is up. Your attempt has been submitted.");
    }

    const entry = await this.prisma.attemptQuestion.findFirst({
      where: { id: attemptQuestionId, attemptId },
      select: { id: true, questionId: true },
    });
    if (!entry) throw new NotFoundException("Question not found in this attempt.");

    const hasResponse =
      Boolean(input.responseText?.trim()) ||
      (input.recordingSeconds !== null && input.recordingSeconds !== undefined);

    if (input.selectedOptionId) {
      const option = await this.prisma.questionOption.findFirst({
        where: { id: input.selectedOptionId, questionId: entry.questionId },
        select: { id: true },
      });
      if (!option) throw new BadRequestException("That option does not belong to this question.");
    }

    const existing = await this.prisma.attemptAnswer.findUnique({
      where: { attemptQuestionId },
    });
    if (existing && existing.revision > input.revision) {
      return {
        saved: false,
        stale: true,
        revision: existing.revision,
        selectedOptionId: existing.selectedOptionId,
        responseText: existing.responseText,
        markedForReview: existing.markedForReview,
      };
    }

    const now = new Date();
    const answered = Boolean(input.selectedOptionId) || hasResponse;
    const saved = await this.prisma.attemptAnswer.upsert({
      where: { attemptQuestionId },
      update: {
        selectedOptionId: input.selectedOptionId,
        responseText: input.responseText ?? null,
        recordingSeconds: input.recordingSeconds ?? null,
        markedForReview: input.markedForReview,
        confidence: input.confidence ?? null,
        revision: input.revision,
        answeredAt: answered ? (existing?.answeredAt ?? now) : existing?.answeredAt,
      },
      create: {
        attemptQuestionId,
        selectedOptionId: input.selectedOptionId,
        responseText: input.responseText ?? null,
        recordingSeconds: input.recordingSeconds ?? null,
        markedForReview: input.markedForReview,
        confidence: input.confidence ?? null,
        revision: input.revision,
        answeredAt: answered ? now : null,
      },
    });

    return {
      saved: true,
      revision: saved.revision,
      selectedOptionId: saved.selectedOptionId,
      responseText: saved.responseText,
      markedForReview: saved.markedForReview,
    };
  }

  async recordEvent(
    user: SessionUser,
    attemptId: string,
    input: AttemptEventInput,
  ): Promise<{ recorded: true }> {
    const attempt = await this.prisma.testAttempt.findFirst({
      where: { id: attemptId, userId: user.id },
      select: { id: true, integrityEnabled: true, status: true },
    });
    if (!attempt) throw new NotFoundException("Attempt not found.");
    if (!attempt.integrityEnabled) {
      throw new ForbiddenException("Integrity signals are not enabled for this test.");
    }
    if (attempt.status !== "IN_PROGRESS") {
      throw new ConflictException("This attempt has already been submitted.");
    }
    const type = input.type.toUpperCase() as
      "TAB_BLUR" | "TAB_FOCUS" | "DISCONNECT" | "RECONNECT" | "FULLSCREEN_EXIT";
    await this.prisma.attemptEvent.create({
      data: {
        attemptId,
        type,
        occurredAt: new Date(input.occurredAt),
      },
    });
    return { recorded: true };
  }

  /* ───────────────────────────── Submit ───────────────────────────── */

  async submit(user: SessionUser, attemptId: string, _input: SubmitAttemptInput) {
    const attempt = await this.prisma.testAttempt.findFirst({
      where: { id: attemptId, userId: user.id },
      select: { status: true, expiresAt: true },
    });
    if (!attempt) throw new NotFoundException("Attempt not found.");
    if (attempt.status === "IN_PROGRESS") {
      const expired = Boolean(attempt.expiresAt && attempt.expiresAt.getTime() < Date.now());
      await this.finalize(user, attemptId, expired);
    }
    return this.getResult(user, attemptId);
  }

  /** Save the learner's ETS 0–5 rubric score for a TOEFL speaking or writing response. */
  async saveOpenSelfScore(
    user: SessionUser,
    attemptId: string,
    attemptQuestionId: string,
    input: OpenSelfScoreInput,
  ) {
    const attempt = await this.prisma.testAttempt.findFirst({
      where: { id: attemptId, userId: user.id },
      include: {
        questions: {
          where: { id: attemptQuestionId },
          select: {
            id: true,
            question: { select: { kind: true } },
          },
        },
      },
    });
    if (!attempt) throw new NotFoundException("Attempt not found.");
    if (attempt.status === "IN_PROGRESS") {
      throw new ConflictException("Submit the test before scoring open responses.");
    }
    const entry = attempt.questions[0];
    if (!entry) throw new NotFoundException("Question not found in this attempt.");
    if (entry.question.kind === "MCQ") {
      throw new BadRequestException(
        "Only speaking and writing responses can be scored on the rubric.",
      );
    }
    const score = Math.round(input.score);
    if (score < 0 || score > 5) {
      throw new BadRequestException("Rubric scores must be between 0 and 5.");
    }
    await this.prisma.attemptAnswer.upsert({
      where: { attemptQuestionId: entry.id },
      update: { selfScore: score, selfScoredAt: new Date() },
      create: { attemptQuestionId: entry.id, selfScore: score, selfScoredAt: new Date() },
    });
    return this.getResult(user, attemptId);
  }

  private toeflSectionKeyFromName(name: string): ToeflSectionKey | null {
    const lower = name.trim().toLowerCase();
    if (lower.startsWith("reading")) return "reading";
    if (lower.startsWith("listening")) return "listening";
    if (lower.startsWith("writing")) return "writing";
    if (lower.startsWith("speaking")) return "speaking";
    return null;
  }

  /**
   * Build the ETS-standard TOEFL iBT 2026 score report from server-persisted answers only.
   * Reading and Listening are scored from correct MCQ answers. Writing combines the ten
   * Build a Sentence items with the learner's 0–5 rubric ratings for Write an Email and
   * Write for an Academic Discussion (raw 0–20). Speaking sums the eleven 0–5 task ratings
   * (raw 0–55). The overall score is the average of the four section bands rounded to the
   * nearest half band. Scores are validated before they are returned.
   */
  private buildToeflReport(attempt: {
    template: { sections: Array<{ id: string; name: string; sortOrder: number }> } | null;
    questions: Array<{
      id: string;
      position: number;
      sectionId: string | null;
      answer: { selectedOptionId: string | null; selfScore: number | null } | null;
      question: {
        kind: "MCQ" | "SPEAKING" | "WRITING";
        publicId: string;
        correctOptionId: string | null;
        topic: { name: string };
        options: Array<{ id: string; isCorrect: boolean }>;
      };
    }>;
  }): ToeflScoreReportDto {
    const labels: Record<ToeflSectionKey, string> = {
      reading: "Reading",
      listening: "Listening",
      writing: "Writing",
      speaking: "Speaking",
    };
    const sectionKeyById = new Map<string, ToeflSectionKey>();
    for (const section of [...(attempt.template?.sections ?? [])].sort(
      (a, b) => a.sortOrder - b.sortOrder,
    )) {
      const key = this.toeflSectionKeyFromName(section.name);
      if (key) sectionKeyById.set(section.id, key);
    }
    const buckets: Record<ToeflSectionKey, typeof attempt.questions> = {
      reading: [],
      listening: [],
      writing: [],
      speaking: [],
    };
    for (const entry of [...attempt.questions].sort((a, b) => a.position - b.position)) {
      if (!entry.sectionId) continue;
      const key = sectionKeyById.get(entry.sectionId);
      if (key) buckets[key].push(entry);
    }

    const isCorrect = (entry: (typeof attempt.questions)[number]): boolean => {
      const correctOptionId =
        entry.question.correctOptionId ??
        entry.question.options.find((option) => option.isCorrect)?.id ??
        null;
      return Boolean(
        correctOptionId &&
          entry.answer?.selectedOptionId !== null &&
          entry.answer?.selectedOptionId === correctOptionId,
      );
    };
    const toOpenTask = (
      entry: (typeof attempt.questions)[number],
    ): ToeflOpenTaskReport => ({
      attemptQuestionId: entry.id,
      kind: entry.question.kind === "SPEAKING" ? "SPEAKING" : "WRITING",
      label: entry.question.topic.name,
      selfScore: entry.answer?.selfScore ?? null,
      maxScore: 5,
    });

    const receptive = (key: "reading" | "listening") => {
      const entries = buckets[key].filter((entry) => entry.question.kind === "MCQ");
      const correct = entries.filter(isCorrect).length;
      const result =
        entries.length > 0 ? scoreToeflReceptiveSection(key, correct, entries.length) : null;
      return { result, correct, total: entries.length };
    };
    const reading = receptive("reading");
    const listening = receptive("listening");

    // Writing: Build a Sentence (1 point each) plus two open tasks rated 0–5.
    const writingEntries = buckets.writing;
    const buildSentenceEntries = writingEntries.filter(
      (entry) => entry.question.kind === "MCQ",
    );
    const buildSentenceCorrect = buildSentenceEntries.filter(isCorrect).length;
    const writingOpenEntries = writingEntries.filter((entry) => entry.question.kind !== "MCQ");
    const emailEntry =
      writingOpenEntries.find(
        (entry) =>
          /email/i.test(entry.question.topic.name) || /WR-EMAIL/i.test(entry.question.publicId),
      ) ??
      writingOpenEntries[0] ??
      null;
    const discussionEntry =
      writingOpenEntries.find(
        (entry) =>
          entry !== emailEntry &&
          (/discussion/i.test(entry.question.topic.name) || /WR-DISC/i.test(entry.question.publicId)),
      ) ??
      writingOpenEntries.find((entry) => entry !== emailEntry) ??
      null;
    let writingResult: ToeflSectionResult | null = null;
    const hasOpenWriting = writingOpenEntries.length > 0;
    if (hasOpenWriting) {
      if (
        emailEntry?.answer?.selfScore !== null &&
        emailEntry?.answer?.selfScore !== undefined &&
        discussionEntry?.answer?.selfScore !== null &&
        discussionEntry?.answer?.selfScore !== undefined
      ) {
        writingResult = scoreToeflWriting({
          buildSentenceCorrect,
          buildSentenceTotal: buildSentenceEntries.length,
          emailScore: emailEntry.answer.selfScore,
          discussionScore: discussionEntry.answer.selfScore,
        });
      }
    } else if (buildSentenceEntries.length > 0) {
      writingResult = scoreToeflRawSection(
        "writing",
        buildSentenceCorrect,
        buildSentenceEntries.length,
      );
    }
    const writingOpenTasks = writingOpenEntries.map(toOpenTask);
    const writingMaxRaw =
      buildSentenceEntries.length + (hasOpenWriting ? writingOpenEntries.length * 5 : 0);

    // Speaking: eleven tasks rated 0–5 each (raw 0–55).
    const speakingEntries = buckets.speaking;
    const speakingScores = speakingEntries.map((entry) => entry.answer?.selfScore ?? null);
    const speakingResult =
      speakingEntries.length === 11 && speakingScores.every((score) => score !== null)
        ? scoreToeflSpeaking(speakingScores as number[])
        : null;
    const speakingOpenTasks = speakingEntries.map(toOpenTask);

    const sectionReport = (
      key: ToeflSectionKey,
      result: ToeflSectionResult | null,
      correct: number | null,
      total: number | null,
      maxRaw: number,
      openTasks: ToeflOpenTaskReport[],
    ): ToeflSectionReport => ({
      key,
      label: labels[key],
      status: result ? "scored" : "pending_review",
      band: result?.band ?? null,
      cefr: result?.cefr ?? null,
      legacyScaled: result?.legacyScaled ?? null,
      raw: result?.raw ?? null,
      maxRaw: result?.maxRaw ?? maxRaw,
      correct,
      total,
      openTasks,
    });

    const sections: ToeflSectionReport[] = [
      sectionReport(
        "reading",
        reading.result,
        reading.result?.raw ?? null,
        reading.total > 0 ? reading.total : null,
        reading.total,
        [],
      ),
      sectionReport(
        "listening",
        listening.result,
        listening.result?.raw ?? null,
        listening.total > 0 ? listening.total : null,
        listening.total,
        [],
      ),
      sectionReport(
        "writing",
        writingResult,
        buildSentenceEntries.length > 0 ? buildSentenceCorrect : null,
        buildSentenceEntries.length > 0 ? buildSentenceEntries.length : null,
        writingMaxRaw,
        writingOpenTasks,
      ),
      sectionReport(
        "speaking",
        speakingResult,
        null,
        speakingEntries.length > 0 ? speakingEntries.length : null,
        speakingEntries.length * 5,
        speakingOpenTasks,
      ),
    ];

    let fullReport: ToeflScoreReport | null = null;
    let validation: { valid: boolean; issues: string[] } = { valid: false, issues: [] };
    if (reading.result && listening.result && writingResult && speakingResult) {
      fullReport = {
        reading: reading.result,
        listening: listening.result,
        writing: writingResult,
        speaking: speakingResult,
        overall: combineToeflSections({
          reading: reading.result,
          listening: listening.result,
          writing: writingResult,
          speaking: speakingResult,
        }),
      };
      validation = validateToeflReport(fullReport);
      // Never report a score that fails the ETS consistency checks.
      if (!validation.valid) fullReport = null;
    }

    return {
      scale: "1–6",
      step: 0.5,
      standard: "ETS TOEFL iBT 2026 band scale",
      validated: fullReport !== null && validation.valid,
      validationIssues: validation.issues,
      sections,
      overall: {
        status: fullReport ? "scored" : "pending_review",
        band: fullReport?.overall.band ?? null,
        cefr: fullReport?.overall.cefr ?? null,
        average: fullReport?.overall.average ?? null,
        comparable120: fullReport?.overall.comparable120 ?? null,
        legacyMin: fullReport?.overall.legacyMin ?? null,
        legacyMax: fullReport?.overall.legacyMax ?? null,
      },
    };
  }

  private async finalize(user: SessionUser, attemptId: string, expired: boolean): Promise<void> {
    const attempt = await this.prisma.testAttempt.findFirst({
      where: { id: attemptId, userId: user.id },
      include: {
        template: { include: { sections: true } },
        questions: {
          include: {
            answer: true,
            question: {
              include: {
                options: true,
                topic: { select: { name: true } },
              },
            },
          },
        },
      },
    });
    if (!attempt || attempt.status !== "IN_PROGRESS") return;

    const scored: ScoredQuestion[] = [];
    for (const entry of attempt.questions) {
      // Speaking and writing tasks are reviewed by the learner, never auto-scored.
      if (entry.question.kind !== "MCQ") continue;
      const correctOption =
        entry.question.options.find((option) => option.id === entry.question.correctOptionId) ??
        entry.question.options.find((option) => option.isCorrect);
      if (!correctOption) continue;
      scored.push({
        questionId: entry.questionId,
        topicId: entry.question.topicId,
        topicName: entry.question.topic.name,
        difficulty: entry.question.difficulty,
        correctOptionId: correctOption.id,
        selectedOptionId: entry.answer?.selectedOptionId ?? null,
        markedForReview: entry.answer?.markedForReview ?? false,
        sectionId: entry.sectionId,
      });
    }

    const sectionRules: Record<
      string,
      { marksPerQuestion: number; negativeMarksPerWrong: number }
    > = {};
    if (attempt.template) {
      for (const section of attempt.template.sections) {
        sectionRules[section.id] = {
          marksPerQuestion: section.marksPerQuestion,
          negativeMarksPerWrong: section.negativeMarksPerWrong,
        };
      }
    }

    const result = scoreAttempt(scored, {
      marksPerQuestion: 1,
      negativeMarksPerWrong: 0,
      allowNegativeTotal: false,
      sectionRules,
    });

    const now = new Date();
    const timeSpentSeconds = Math.max(
      0,
      Math.round((now.getTime() - attempt.startedAt.getTime()) / 1000),
    );
    const finalStatus = expired ? "EXPIRED" : "SUBMITTED";

    await this.prisma.$transaction(async (tx) => {
      await tx.testAttempt.update({
        where: { id: attemptId },
        data: { status: finalStatus, submittedAt: now, timeSpentSeconds },
      });

      await tx.testResult.create({
        data: {
          attemptId,
          score: result.rawScore,
          maxScore: result.maxScore,
          percentage: result.percentage,
          accuracy: result.accuracy,
          correct: result.correct,
          incorrect: result.incorrect,
          skipped: result.skipped,
          markedForReview: result.markedForReview,
          timeSpentSeconds,
          topicBreakdown: JSON.parse(JSON.stringify(result.topics)),
        },
      });

      for (const entry of attempt.questions) {
        if (entry.question.kind !== "MCQ") continue;
        if (!entry.answer || entry.answer.selectedOptionId === null) {
          await tx.question.update({
            where: { id: entry.questionId },
            data: { skipCount: { increment: 1 } },
          });
          continue;
        }
        const isCorrect = entry.answer.selectedOptionId === entry.question.correctOptionId;
        await tx.question.update({
          where: { id: entry.questionId },
          data: isCorrect
            ? { correctCount: { increment: 1 } }
            : { incorrectCount: { increment: 1 } },
        });
      }

      const byTopic = new Map<
        string,
        { correct: boolean; difficulty: (typeof scored)[number]["difficulty"] }[]
      >();
      for (const entry of attempt.questions) {
        if (entry.question.kind !== "MCQ") continue;
        if (!entry.answer || entry.answer.selectedOptionId === null) continue;
        const correct = entry.answer.selectedOptionId === entry.question.correctOptionId;
        const list = byTopic.get(entry.question.topicId) ?? [];
        list.push({ correct, difficulty: entry.question.difficulty });
        byTopic.set(entry.question.topicId, list);
      }

      for (const [topicId, observations] of byTopic.entries()) {
        const current = await tx.masteryEstimate.findUnique({
          where: { userId_topicId: { userId: user.id, topicId } },
        });
        const state: MasteryState = current
          ? {
              alpha: current.alpha,
              beta: current.beta,
              correct: current.correct,
              total: current.sampleSize,
            }
          : { alpha: 2, beta: 2, correct: 0, total: 0 };
        const updated = updateMastery(state, observations);
        await tx.masteryEstimate.upsert({
          where: { userId_topicId: { userId: user.id, topicId } },
          update: {
            alpha: updated.alpha,
            beta: updated.beta,
            correct: updated.correct,
            sampleSize: updated.total,
            lastPracticedAt: now,
          },
          create: {
            userId: user.id,
            topicId,
            alpha: updated.alpha,
            beta: updated.beta,
            correct: updated.correct,
            sampleSize: updated.total,
            lastPracticedAt: now,
          },
        });
      }

      for (const entry of attempt.questions) {
        if (entry.question.kind !== "MCQ") continue;
        if (!entry.answer) continue;
        const correct = entry.answer.selectedOptionId === entry.question.correctOptionId;
        const existing = await tx.reviewSchedule.findUnique({
          where: { userId_questionId: { userId: user.id, questionId: entry.questionId } },
        });
        const scheduled = scheduleReview(
          existing
            ? {
                intervalDays: existing.intervalDays,
                easeFactor: existing.easeFactor,
                repetitions: existing.repetitions,
                dueAt: existing.dueAt.toISOString(),
              }
            : { intervalDays: 0, easeFactor: 2.5, repetitions: 0, dueAt: now.toISOString() },
          { correct, confidence: entry.answer.confidence },
          now,
        );
        await tx.reviewSchedule.upsert({
          where: { userId_questionId: { userId: user.id, questionId: entry.questionId } },
          update: {
            dueAt: new Date(scheduled.dueAt),
            intervalDays: scheduled.intervalDays,
            easeFactor: scheduled.easeFactor,
            repetitions: scheduled.repetitions,
            lastReviewedAt: now,
          },
          create: {
            userId: user.id,
            questionId: entry.questionId,
            dueAt: new Date(scheduled.dueAt),
            intervalDays: scheduled.intervalDays,
            easeFactor: scheduled.easeFactor,
            repetitions: scheduled.repetitions,
            lastReviewedAt: now,
          },
        });
      }

      await tx.activityEvent.create({
        data: {
          userId: user.id,
          name: "test_completed",
          locale: user.locale,
          consentBasis: "contract",
          properties: {
            attemptId,
            mode: attempt.mode,
            percentage: result.percentage,
            questions: result.totalQuestions,
          },
        },
      });
    });
  }

  async getResult(user: SessionUser, attemptId: string) {
    const attempt = await this.prisma.testAttempt.findFirst({
      where: { id: attemptId, userId: user.id },
      include: {
        result: true,
        template: { include: { sections: { orderBy: { sortOrder: "asc" } } } },
        questions: {
          orderBy: { position: "asc" },
          include: {
            answer: true,
            question: {
              include: {
                options: { orderBy: { sortOrder: "asc" } },
                translations: true,
                topic: { select: { id: true, name: true, nameNe: true } },
                source: true,
                assets: true,
                subtopic: { select: { name: true } },
              },
            },
          },
        },
      },
    });
    if (!attempt) throw new NotFoundException("Attempt not found.");
    if (!attempt.result) {
      throw new ConflictException("This attempt has not been submitted yet.");
    }

    const releaseAt =
      attempt.template?.releasePolicy === "DELAYED" && attempt.submittedAt
        ? new Date(attempt.submittedAt.getTime() + attempt.template.releaseDelayMinutes * 60_000)
        : null;
    const releaseAllowed =
      !attempt.template ||
      attempt.template.releasePolicy === "IMMEDIATE" ||
      attempt.template.releasePolicy === "AFTER_SUBMIT" ||
      (attempt.template.releasePolicy === "DELAYED" &&
        releaseAt !== null &&
        releaseAt.getTime() <= Date.now());

    const preference = await this.prisma.userPreference.findUnique({
      where: { userId: user.id },
      select: { locale: true },
    });
    const locale = preference?.locale ?? "en";
    const assetUrls = await this.storage.signedUrls(
      attempt.questions.flatMap((entry) => entry.question.assets.map((asset) => asset.storageKey)),
      QUESTION_ASSET_DELIVERY_TTL_SECONDS,
    );
    const questionIds = attempt.questions.map((entry) => entry.question.id);
    const [bookmarkRows, noteRows] = await Promise.all([
      this.prisma.bookmark.findMany({
        where: { userId: user.id, questionId: { in: questionIds } },
        select: { questionId: true },
      }),
      this.prisma.personalNote.findMany({
        where: { userId: user.id, questionId: { in: questionIds } },
        select: { questionId: true, body: true },
      }),
    ]);
    const bookmarked = new Set(bookmarkRows.map((row) => row.questionId));
    const notes = new Map(noteRows.map((row) => [row.questionId, row.body]));

    let percentile: number | null = null;
    if (attempt.template) {
      const cohortSize = await this.prisma.testResult.count({
        where: { attempt: { templateId: attempt.template.id, status: "SUBMITTED" } },
      });
      if (cohortSize >= 200) {
        const cohort = await this.prisma.testResult.findMany({
          where: { attempt: { templateId: attempt.template.id, status: "SUBMITTED" } },
          select: { percentage: true },
          take: 5_000,
        });
        percentile = computePercentile(
          attempt.result.percentage,
          cohort.map((entry) => entry.percentage),
        );
      }
    }

    return {
      attemptId: attempt.id,
      mode: attempt.mode,
      status: attempt.status,
      submittedAt: attempt.submittedAt,
      template: attempt.template
        ? {
            slug: attempt.template.slug,
            name: attempt.template.name,
            durationMinutes: attempt.template.durationMinutes,
          }
        : null,
      score: {
        score: attempt.result.score,
        maxScore: attempt.result.maxScore,
        percentage: attempt.result.percentage,
        accuracy: attempt.result.accuracy,
        correct: attempt.result.correct,
        incorrect: attempt.result.incorrect,
        skipped: attempt.result.skipped,
        markedForReview: attempt.result.markedForReview,
        timeSpentSeconds: attempt.result.timeSpentSeconds,
        percentile,
        topics: attempt.result.topicBreakdown as unknown as TopicBreakdownEntry[],
      },
      toefl: attempt.template?.slug.startsWith("toefl")
        ? this.buildToeflReport(attempt)
        : null,
      reviewAvailable: releaseAllowed,
      releasesAt: releaseAt?.toISOString() ?? null,
      review: releaseAllowed
        ? attempt.questions.map((entry) => {
            const translation =
              entry.question.translations.find((item) => item.locale === locale) ??
              entry.question.translations.find((item) => item.locale === "en");
            const selected = entry.answer?.selectedOptionId ?? null;
            const correct = entry.question.correctOptionId;
            return {
              attemptQuestionId: entry.id,
              questionId: entry.question.id,
              position: entry.position,
              publicId: entry.question.publicId,
              stem: translation?.stem ?? entry.question.stem,
              explanation: translation?.explanation ?? entry.question.explanation,
              language: translation?.locale ?? "en",
              topic: entry.question.topic,
              subtopic: entry.question.subtopic?.name ?? null,
              difficulty: entry.question.difficulty,
              kind: entry.question.kind,
              selectedOptionId: selected,
              responseText: entry.answer?.responseText ?? null,
              recordingSeconds: entry.answer?.recordingSeconds ?? null,
              selfScore: entry.answer?.selfScore ?? null,
              correctOptionId: correct,
              isCorrect: entry.question.kind === "MCQ" && selected !== null && selected === correct,
              markedForReview: entry.answer?.markedForReview ?? false,
              bookmarked: bookmarked.has(entry.question.id),
              note: notes.get(entry.question.id) ?? null,
              options: entry.question.options.map((option) => ({
                id: option.id,
                text: option.text,
                isCorrect: option.id === correct,
              })),
              assets: entry.question.assets
                .map((asset) => ({
                  id: asset.id,
                  url: assetUrls.get(asset.storageKey) ?? null,
                  altText: asset.altText,
                  width: asset.width,
                  height: asset.height,
                }))
                .filter((asset) => asset.url !== null),
              source: entry.question.source
                ? {
                    title: entry.question.source.title,
                    url: entry.question.source.url,
                    publisher: entry.question.source.publisher,
                    year: entry.question.source.year,
                  }
                : null,
            };
          })
        : [],
      explanationWithheld: !releaseAllowed,
    };
  }

  async history(user: SessionUser) {
    const attempts = await this.prisma.testAttempt.findMany({
      where: { userId: user.id, status: { in: ["SUBMITTED", "EXPIRED"] } },
      orderBy: { submittedAt: "desc" },
      take: 20,
      include: {
        result: { select: { percentage: true, accuracy: true } },
        template: { select: { name: true, slug: true } },
      },
    });
    return {
      attempts: attempts.map((attempt) => ({
        id: attempt.id,
        mode: attempt.mode,
        template: attempt.template,
        submittedAt: attempt.submittedAt,
        totalQuestions: attempt.totalQuestions,
        percentage: attempt.result?.percentage ?? null,
        accuracy: attempt.result?.accuracy ?? null,
      })),
    };
  }
}
