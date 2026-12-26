import { Injectable } from "@nestjs/common";
import {
  buildRecommendations,
  estimateReadiness,
  summariseMastery,
} from "@prashnex/content-engine";
import { PrismaService } from "../../infra/prisma.service";
import { DAILY_CHALLENGE_FLAG, FeatureFlagsService } from "../../common/feature-flags.service";
import type { SessionUser } from "../../common/request-types";

interface BreakdownEntry {
  topicId: string;
  topicName: string | null;
  total: number;
  correct: number;
  incorrect: number;
  skipped: number;
  accuracy: number;
}

function startOfWeekUtc(now: Date): Date {
  const copy = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  copy.setUTCDate(copy.getUTCDate() - ((copy.getUTCDay() + 6) % 7));
  return copy;
}

@Injectable()
export class LearningService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly flags: FeatureFlagsService,
  ) {}

  async dashboard(user: SessionUser) {
    const now = new Date();
    const weekStart = startOfWeekUtc(now);
    const todayStart = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
    );
    const since28 = new Date(now.getTime() - 28 * 86_400_000);
    const since30 = new Date(now.getTime() - 30 * 86_400_000);

    const userExams = await this.prisma.userExam.findMany({
      where: { userId: user.id },
      include: { exam: { select: { slug: true, name: true, nameNe: true } } },
      orderBy: { isPrimary: "desc" },
    });
    const chosenExamSlugs = userExams.map((entry) => entry.exam.slug);
    const hasChosen = chosenExamSlugs.length > 0;
    const chosenExamWhere = hasChosen ? { slug: { in: chosenExamSlugs } } : undefined;
    const chosenQuestionWhere = chosenExamWhere
      ? {
          topic: {
            section: {
              subject: {
                syllabusVersion: { exam: chosenExamWhere },
              },
            },
          },
        }
      : undefined;
    const chosenMasteryTopicWhere = chosenExamWhere
      ? {
          section: {
            subject: {
              syllabusVersion: { exam: chosenExamWhere },
            },
          },
        }
      : undefined;

    const [
      attempts,
      mastery,
      dueReviews,
      inProgress,
      preference,
      diagnostic,
      dailyEnabled,
      dailyAttempt,
    ] = await Promise.all([
      this.prisma.testAttempt.findMany({
        where: {
          userId: user.id,
          status: "SUBMITTED",
          ...(chosenQuestionWhere
            ? { questions: { some: { question: chosenQuestionWhere } } }
            : {}),
        },
        orderBy: { submittedAt: "desc" },
        take: 100,
        include: {
          result: true,
          template: { select: { name: true, slug: true } },
        },
      }),
      this.prisma.masteryEstimate.findMany({
        where: {
          userId: user.id,
          sampleSize: { gt: 0 },
          ...(chosenMasteryTopicWhere ? { topic: chosenMasteryTopicWhere } : {}),
        },
        include: {
          topic: {
            include: {
              section: {
                include: {
                  subject: {
                    include: { syllabusVersion: { include: { exam: true } } },
                  },
                },
              },
            },
          },
        },
      }),
      this.prisma.reviewSchedule.count({
        where: {
          userId: user.id,
          dueAt: { lte: now },
          ...(chosenQuestionWhere ? { question: chosenQuestionWhere } : {}),
        },
      }),
      this.prisma.testAttempt.findFirst({
        where: { userId: user.id, status: "IN_PROGRESS" },
        orderBy: { startedAt: "desc" },
        select: { id: true, mode: true, totalQuestions: true, startedAt: true, expiresAt: true },
      }),
      this.prisma.userPreference.findUnique({ where: { userId: user.id } }),
      this.prisma.testAttempt.findFirst({
        where: {
          userId: user.id,
          mode: "DIAGNOSTIC",
          status: "SUBMITTED",
          ...(chosenQuestionWhere
            ? { questions: { some: { question: chosenQuestionWhere } } }
            : {}),
        },
        select: { id: true },
      }),
      this.flags.isEnabled(DAILY_CHALLENGE_FLAG, user),
      this.prisma.testAttempt.findFirst({
        where: { userId: user.id, mode: "DAILY", startedAt: { gte: todayStart } },
        orderBy: { startedAt: "desc" },
        select: {
          id: true,
          status: true,
          totalQuestions: true,
          result: { select: { percentage: true } },
        },
      }),
    ]);

    const answeredInProgress = inProgress
      ? await this.prisma.attemptQuestion.count({
          where: {
            attemptId: inProgress.id,
            answer: {
              is: {
                OR: [
                  { selectedOptionId: { not: null } },
                  { responseText: { not: null } },
                  { recordingSeconds: { not: null } },
                ],
              },
            },
          },
        })
      : 0;

    const totalCorrect = attempts.reduce((sum, attempt) => sum + (attempt.result?.correct ?? 0), 0);
    const totalIncorrect = attempts.reduce(
      (sum, attempt) => sum + (attempt.result?.incorrect ?? 0),
      0,
    );
    const totalSkipped = attempts.reduce((sum, attempt) => sum + (attempt.result?.skipped ?? 0), 0);
    const totalSeconds = attempts.reduce(
      (sum, attempt) => sum + (attempt.result?.timeSpentSeconds ?? 0),
      0,
    );
    const attempted = totalCorrect + totalIncorrect;

    const weeklySeconds = attempts
      .filter((attempt) => attempt.submittedAt && attempt.submittedAt >= weekStart)
      .reduce((sum, attempt) => sum + (attempt.result?.timeSpentSeconds ?? 0), 0);

    const activeDays = new Set(
      attempts
        .filter((attempt) => attempt.submittedAt && attempt.submittedAt >= since28)
        .map((attempt) => attempt.submittedAt?.toISOString().slice(0, 10))
        .filter((value): value is string => Boolean(value)),
    );

    const submittedDays = new Set(
      attempts
        .filter((attempt) => attempt.submittedAt)
        .map((attempt) => attempt.submittedAt?.toISOString().slice(0, 10))
        .filter((value): value is string => Boolean(value)),
    );
    let streak = 0;
    const cursor = new Date(now);
    if (!submittedDays.has(cursor.toISOString().slice(0, 10))) {
      cursor.setUTCDate(cursor.getUTCDate() - 1);
    }
    while (submittedDays.has(cursor.toISOString().slice(0, 10))) {
      streak += 1;
      cursor.setUTCDate(cursor.getUTCDate() - 1);
    }

    const breakdownTopicIds = new Set<string>();
    for (const attempt of attempts) {
      const breakdown = (attempt.result?.topicBreakdown ?? []) as unknown as BreakdownEntry[];
      for (const entry of breakdown) breakdownTopicIds.add(entry.topicId);
    }
    const topicExamRows =
      breakdownTopicIds.size > 0
        ? await this.prisma.topic.findMany({
            where: { id: { in: [...breakdownTopicIds] } },
            select: {
              id: true,
              section: {
                select: {
                  subject: {
                    select: {
                      syllabusVersion: { select: { exam: { select: { slug: true } } } },
                    },
                  },
                },
              },
            },
          })
        : [];
    const topicExamSlug = new Map(
      topicExamRows.map((topic) => [
        topic.id,
        topic.section.subject.syllabusVersion.exam.slug,
      ]),
    );

    const topicStats = new Map<
      string,
      { topicName: string; examSlug: string; correct: number; attempted: number; total: number }
    >();
    for (const attempt of attempts) {
      const breakdown = (attempt.result?.topicBreakdown ?? []) as unknown as BreakdownEntry[];
      for (const entry of breakdown) {
        const examSlug = topicExamSlug.get(entry.topicId) ?? chosenExamSlugs[0] ?? "";
        if (hasChosen && !chosenExamSlugs.includes(examSlug)) continue;
        const current = topicStats.get(entry.topicId) ?? {
          topicName: entry.topicName ?? "Topic",
          examSlug,
          correct: 0,
          attempted: 0,
          total: 0,
        };
        current.correct += entry.correct;
        current.attempted += entry.correct + entry.incorrect;
        current.total += entry.total;
        topicStats.set(entry.topicId, current);
      }
    }

    const topicPerformance = [...topicStats.entries()].map(([topicId, stats]) => ({
      topicId,
      topicName: stats.topicName,
      examSlug: stats.examSlug,
      attempts: stats.total,
      accuracy: stats.attempted === 0 ? 0 : Math.round((stats.correct / stats.attempted) * 100),
      lastPracticedAt: attempts[0]?.submittedAt?.toISOString() ?? null,
    }));

    const mistakeRows = await this.prisma.attemptQuestion.findMany({
      where: {
        attempt: { userId: user.id, status: "SUBMITTED", submittedAt: { gte: since30 } },
        ...(chosenQuestionWhere ? { question: chosenQuestionWhere } : {}),
      },
      include: {
        answer: true,
        question: { select: { correctOptionId: true } },
      },
      take: 500,
    });
    const unreviewedMistakes = new Set(
      mistakeRows
        .filter(
          (row) =>
            !row.answer ||
            row.answer.selectedOptionId === null ||
            row.answer.selectedOptionId !== row.question.correctOptionId,
        )
        .map((row) => row.questionId),
    ).size;

    const readinessTopics = mastery.map((entry) => {
      const summary = summariseMastery({
        alpha: entry.alpha,
        beta: entry.beta,
        correct: entry.correct,
        total: entry.sampleSize,
      });
      return {
        topicId: entry.topicId,
        weight: 1,
        mastery: summary.mastery,
        confidence: summary.confidence,
        sampleSize: summary.sampleSize,
      };
    });

    const readiness = estimateReadiness({
      topics: readinessTopics,
      consistencyDays: activeDays.size,
      windowDays: 28,
      targetConsistencyDays: 20,
    });

    const targetDate = userExams[0]?.targetExamDate;
    const weeklyGoalMinutes = preference?.weeklyGoalMinutes ?? 300;
    const weeklyMinutes = Math.round(weeklySeconds / 60);

    let recommendations = buildRecommendations({
      topics: topicPerformance,
      dueReviewCount: dueReviews,
      unreviewedMistakeCount: unreviewedMistakes,
      targetExamDate: targetDate ? targetDate.toISOString().slice(0, 10) : null,
      weeklyGoalMinutes,
      weeklyMinutes,
      hasDiagnostic: Boolean(diagnostic),
      now: now.toISOString(),
      limit: 3,
    });

    const primaryExam = userExams[0]?.exam;
    if (
      primaryExam &&
      (primaryExam.slug === "loksewa" || primaryExam.slug === "computer-engineering")
    ) {
      recommendations = [
        ...recommendations,
        {
          code: "study_notes" as const,
          priority: 85,
          examSlug: primaryExam.slug,
          title: `Today: read ${primaryExam.name} notes`,
          description:
            "Open your notes library, read one subject and revise it before practice.",
          params: {},
        },
      ]
        .sort((a, b) => b.priority - a.priority)
        .slice(0, 3);
    }
    if (recommendations.length === 0 && primaryExam) {
      recommendations = [
        {
          code: "daily_focus" as const,
          priority: 10,
          examSlug: primaryExam.slug,
          title: `Practice ${primaryExam.name} today`,
          description: "A short focused set keeps your preparation moving.",
          params: { count: 10 },
        },
      ];
    }

    const sortedTopics = [...topicPerformance].sort(
      (a, b) => a.accuracy - b.accuracy || b.attempts - a.attempts,
    );

    return {
      learner: {
        displayName: user.displayName,
        locale: user.locale,
      },
      exams: userExams.map((entry) => ({
        slug: entry.exam.slug,
        name: entry.exam.name,
        nameNe: entry.exam.nameNe,
        isPrimary: entry.isPrimary,
        targetExamDate: entry.targetExamDate?.toISOString().slice(0, 10) ?? null,
        daysUntilTarget: entry.targetExamDate
          ? Math.max(0, Math.ceil((entry.targetExamDate.getTime() - now.getTime()) / 86_400_000))
          : null,
      })),
      streak: {
        days: streak,
        activeDaysInLast28: activeDays.size,
      },
      weeklyGoal: {
        targetMinutes: weeklyGoalMinutes,
        completedMinutes: weeklyMinutes,
        percentage:
          weeklyGoalMinutes === 0
            ? 0
            : Math.min(100, Math.round((weeklyMinutes / weeklyGoalMinutes) * 100)),
      },
      totals: {
        attempts: attempts.length,
        questionsAttempted: attempted,
        correct: totalCorrect,
        incorrect: totalIncorrect,
        skipped: totalSkipped,
        accuracy: attempted === 0 ? 0 : Math.round((totalCorrect / attempted) * 100),
        studyMinutes: Math.round(totalSeconds / 60),
      },
      readiness,
      weakTopics: sortedTopics
        .filter((topic) => topic.attempts >= 3 && topic.accuracy < 65)
        .slice(0, 3),
      strongTopics: [...sortedTopics]
        .reverse()
        .filter((topic) => topic.accuracy >= 75)
        .slice(0, 3),
      recentAttempts: attempts.slice(0, 5).map((attempt) => ({
        id: attempt.id,
        mode: attempt.mode,
        template: attempt.template,
        submittedAt: attempt.submittedAt,
        percentage: attempt.result?.percentage ?? null,
        accuracy: attempt.result?.accuracy ?? null,
        questions: attempt.totalQuestions,
      })),
      continueAttempt: inProgress
        ? { ...inProgress, answeredQuestions: answeredInProgress }
        : null,
      dailyChallenge: {
        enabled: dailyEnabled,
        date: now.toISOString().slice(0, 10),
        targetQuestions: 10,
        attemptId: dailyAttempt?.id ?? null,
        status: dailyAttempt?.status ?? "NOT_STARTED",
        completed: dailyAttempt?.status === "SUBMITTED",
        totalQuestions: dailyAttempt?.totalQuestions ?? 0,
        percentage: dailyAttempt?.result?.percentage ?? null,
      },
      recommendations,
      dueReviews,
      unreviewedMistakes,
      mastery: mastery.map((entry) => {
        const summary = summariseMastery({
          alpha: entry.alpha,
          beta: entry.beta,
          correct: entry.correct,
          total: entry.sampleSize,
        });
        return {
          topicId: entry.topicId,
          topicName: entry.topic.name,
          examSlug: entry.topic.section.subject.syllabusVersion.exam.slug,
          mastery: summary.mastery,
          confidence: summary.confidence,
          sampleSize: summary.sampleSize,
          label: summary.label,
        };
      }),
    };
  }
}
