import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { dayIndexFromKey, nepalDayKey } from "../../common/day";
import type { SessionUser } from "../../common/request-types";
import { PrismaService } from "../../infra/prisma.service";

const DAILY_DIFFICULTIES = ["EASY", "MEDIUM", "HARD"] as const;

const examSelect = { slug: true, name: true, nameNe: true } as const;

interface CandidateQuestion {
  id: string;
  difficulty: string;
}

export interface DailyQuestionOption {
  id: string;
  text: string;
}

export interface DailyQuestion {
  id: string;
  difficulty: string;
  stem: string;
  explanation: string;
  correctOptionId: string;
  options: DailyQuestionOption[];
}

export interface SavedDailyAnswer {
  selectedOptionId: string;
  isCorrect: boolean;
}

@Injectable()
export class DailyQuestionsService {
  constructor(private readonly prisma: PrismaService) {}

  async listExams(viewer?: SessionUser) {
    const userExams = viewer
      ? await this.prisma.userExam.findMany({
          where: { userId: viewer.id },
          orderBy: { isPrimary: "desc" },
          select: { examId: true },
        })
      : [];
    const allowedIds = userExams.map((entry) => entry.examId);
    const exams = await this.prisma.exam.findMany({
      where: { isActive: true, ...(allowedIds.length > 0 ? { id: { in: allowedIds } } : {}) },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: { id: true, ...examSelect },
    });
    if (allowedIds.length > 0) {
      const order = new Map(allowedIds.map((id, index) => [id, index]));
      exams.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
    }
    return {
      exams: exams.map((exam) => ({
        slug: exam.slug,
        name: exam.name,
        nameNe: exam.nameNe,
      })),
      personalized: allowedIds.length > 0,
    };
  }

  async getDailyQuestions({
    examSlug,
    locale,
    viewer,
  }: {
    examSlug?: string;
    locale: "en" | "ne";
    viewer?: SessionUser;
  }) {
    const day = nepalDayKey();
    const allowedIds = viewer ? await this.allowedExamIds(viewer.id) : [];
    const exam = examSlug
      ? await this.prisma.exam.findFirst({
          where: { slug: examSlug, isActive: true },
          select: { id: true, ...examSelect },
        })
      : await this.prisma.exam.findFirst({
          where: {
            isActive: true,
            ...(allowedIds.length > 0 ? { id: { in: allowedIds } } : {}),
          },
          orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
          select: { id: true, ...examSelect },
        });
    if (!exam) throw new NotFoundException("Exam not found.");
    if (allowedIds.length > 0 && !allowedIds.includes(exam.id)) {
      throw new ForbiddenException("Daily questions are available only for your selected exam.");
    }

    const questions = await this.getQuestionsForExam(exam.id, day, locale);
    const savedByQuestion = new Map<string, SavedDailyAnswer>();
    if (viewer && questions.length > 0) {
      const responses = await this.prisma.dailyQuestionResponse.findMany({
        where: {
          userId: viewer.id,
          day,
          questionId: { in: questions.map((question) => question.id) },
        },
        select: { questionId: true, selectedOptionId: true, isCorrect: true },
      });
      for (const response of responses) {
        savedByQuestion.set(response.questionId, {
          selectedOptionId: response.selectedOptionId,
          isCorrect: response.isCorrect,
        });
      }
    }

    return {
      day,
      exam: { slug: exam.slug, name: exam.name, nameNe: exam.nameNe },
      signedIn: Boolean(viewer),
      questions: questions.map((question) => ({
        ...question,
        saved: savedByQuestion.get(question.id) ?? null,
      })),
    };
  }

  async saveResponse(
    actor: SessionUser,
    input: { questionId: string; selectedOptionId: string },
  ) {
    const day = nepalDayKey();
    const question = await this.prisma.question.findFirst({
      where: {
        id: input.questionId,
        status: "PUBLISHED",
        deletedAt: null,
        kind: "MCQ",
      },
      select: {
        id: true,
        correctOptionId: true,
        options: { select: { id: true, isCorrect: true } },
        topic: {
          select: {
            section: {
              select: {
                subject: {
                  select: {
                    syllabusVersion: {
                      select: {
                        examId: true,
                        exam: { select: { id: true, slug: true, isActive: true } },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    });
    const exam = question?.topic.section.subject.syllabusVersion.exam;
    if (!question || !exam || !exam.isActive) {
      throw new NotFoundException("Question not found.");
    }

    const allowedIds = await this.allowedExamIds(actor.id);
    if (allowedIds.length > 0 && !allowedIds.includes(exam.id)) {
      throw new ForbiddenException("This question belongs to another exam.");
    }

    const picked = pickDailyCandidates(
      await this.candidateQuestions(exam.id),
      exam.id,
      day,
    );
    if (!picked.some((entry) => entry.id === question.id)) {
      throw new BadRequestException("This question is not part of today's daily set.");
    }

    const selected = question.options.find((option) => option.id === input.selectedOptionId);
    if (!selected) throw new BadRequestException("Choose one of the given options.");
    const correctOptionId =
      question.correctOptionId ?? question.options.find((option) => option.isCorrect)?.id;
    if (!correctOptionId) throw new BadRequestException("This question has no answer key.");
    const isCorrect = selected.id === correctOptionId;

    await this.prisma.dailyQuestionResponse.upsert({
      where: {
        userId_questionId_day: {
          userId: actor.id,
          questionId: question.id,
          day,
        },
      },
      update: {
        selectedOptionId: selected.id,
        isCorrect,
        answeredAt: new Date(),
      },
      create: {
        userId: actor.id,
        questionId: question.id,
        day,
        selectedOptionId: selected.id,
        isCorrect,
      },
    });

    return {
      questionId: question.id,
      selectedOptionId: selected.id,
      isCorrect,
    };
  }

  async getQuestionsForEmail(examSlug: string, day: string, locale: "en" | "ne") {
    const exam = await this.prisma.exam.findFirst({
      where: { slug: examSlug, isActive: true },
      select: { id: true, ...examSelect },
    });
    if (!exam) return null;
    return {
      exam: { slug: exam.slug, name: exam.name, nameNe: exam.nameNe },
      questions: await this.getQuestionsForExam(exam.id, day, locale),
    };
  }

  private async getQuestionsForExam(
    examId: string,
    day: string,
    locale: "en" | "ne",
  ): Promise<DailyQuestion[]> {
    const candidates = await this.candidateQuestions(examId);
    const picked = pickDailyCandidates(candidates, examId, day);
    if (picked.length === 0) return [];

    const questions = await this.prisma.question.findMany({
      where: { id: { in: picked.map((entry) => entry.id) } },
      select: {
        id: true,
        difficulty: true,
        stem: true,
        explanation: true,
        correctOptionId: true,
        options: {
          orderBy: { sortOrder: "asc" },
          select: { id: true, text: true, isCorrect: true },
        },
        translations: {
          where: { locale: { in: [locale, "en"] } },
          select: { locale: true, stem: true, explanation: true },
        },
      },
    });
    const byId = new Map(questions.map((question) => [question.id, question]));

    const results: DailyQuestion[] = [];
    for (const selection of picked) {
      const question = byId.get(selection.id);
      if (!question) continue;
      const translation =
        (locale !== "en"
          ? question.translations.find((item) => item.locale === locale)
          : undefined) ?? question.translations.find((item) => item.locale === "en");
      const correctOptionId =
        question.correctOptionId ?? question.options.find((option) => option.isCorrect)?.id;
      const options = question.options.map((option) => ({ id: option.id, text: option.text }));
      if (!correctOptionId || options.length < 2) continue;
      results.push({
        id: question.id,
        difficulty: selection.difficulty,
        stem: translation?.stem ?? question.stem,
        explanation: translation?.explanation ?? question.explanation,
        correctOptionId,
        options,
      });
    }
    return results;
  }

  private candidateQuestions(examId: string) {
    return this.prisma.question.findMany({
      where: {
        status: "PUBLISHED",
        deletedAt: null,
        kind: "MCQ",
        topic: {
          section: {
            subject: {
              syllabusVersion: { examId, isActive: true },
              isActive: true,
            },
            isActive: true,
          },
          isActive: true,
        },
      },
      select: { id: true, difficulty: true },
      orderBy: { id: "asc" },
    });
  }

  private async allowedExamIds(userId: string): Promise<string[]> {
    const rows = await this.prisma.userExam.findMany({
      where: { userId },
      orderBy: { isPrimary: "desc" },
      select: { examId: true },
    });
    return rows.map((row) => row.examId);
  }
}

/** Small deterministic PRNG (Mulberry32) so every server shows the same set on the same day. */
function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function hashSeed(value: string): number {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function seededShuffle<T>(items: readonly T[], seed: number): T[] {
  const result = [...items];
  const random = mulberry32(seed);
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(random() * (index + 1));
    [result[index], result[swap]] = [result[swap], result[index]];
  }
  return result;
}

/**
 * Picks one EASY, one MEDIUM and one HARD question for the exam and day, then shuffles their order.
 * Each difficulty walks its own shuffled cycle, so the set changes each day when more than one
 * question exists at that difficulty.
 */
export function pickDailyCandidates(
  candidates: readonly CandidateQuestion[],
  examId: string,
  dayKey: string,
): CandidateQuestion[] {
  const dayIndex = dayIndexFromKey(dayKey);
  const byDifficulty = new Map<string, CandidateQuestion[]>();
  for (const difficulty of DAILY_DIFFICULTIES) byDifficulty.set(difficulty, []);
  for (const candidate of candidates) {
    const bucket = byDifficulty.get(candidate.difficulty);
    if (bucket) bucket.push(candidate);
  }

  const picked: CandidateQuestion[] = [];
  const used = new Set<string>();
  for (const difficulty of DAILY_DIFFICULTIES) {
    const bucket = byDifficulty.get(difficulty) ?? [];
    if (bucket.length === 0) continue;
    const ordered = seededShuffle(bucket, hashSeed(`${examId}:${difficulty}`));
    const choice = ordered[dayIndex % ordered.length];
    if (choice) {
      picked.push(choice);
      used.add(choice.id);
    }
  }

  if (picked.length < DAILY_DIFFICULTIES.length) {
    const fill = seededShuffle(candidates, hashSeed(`${examId}:fill:${dayKey}`));
    for (const candidate of fill) {
      if (picked.length >= DAILY_DIFFICULTIES.length) break;
      if (used.has(candidate.id)) continue;
      picked.push(candidate);
      used.add(candidate.id);
    }
  }

  return seededShuffle(picked, hashSeed(`${examId}:order:${dayKey}`)).slice(
    0,
    DAILY_DIFFICULTIES.length,
  ) as CandidateQuestion[];
}
