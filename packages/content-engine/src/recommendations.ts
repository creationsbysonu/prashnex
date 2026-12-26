export interface TopicPerformance {
  topicId: string;
  topicName: string;
  examSlug: string;
  attempts: number;
  /** 0–100 accuracy across attempted questions. */
  accuracy: number;
  lastPracticedAt: string | null;
}

export interface RecommendationContext {
  topics: readonly TopicPerformance[];
  dueReviewCount: number;
  unreviewedMistakeCount: number;
  targetExamDate: string | null;
  weeklyGoalMinutes: number;
  weeklyMinutes: number;
  hasDiagnostic: boolean;
  now: string;
  limit?: number;
}

export type RecommendationCode =
  | "diagnostic"
  | "spaced_review"
  | "review_mistakes"
  | "weak_topic"
  | "goal_gap"
  | "exam_countdown"
  | "keep_momentum"
  | "study_notes"
  | "daily_focus";

export interface Recommendation {
  code: RecommendationCode;
  priority: number;
  topicId?: string;
  examSlug?: string;
  /** English fallback copy; clients localise from `code` + `params`. */
  title: string;
  description: string;
  params: {
    accuracy?: number;
    count?: number;
    minutesRemaining?: number;
    daysUntilExam?: number;
    topicName?: string;
  };
}

const DAY_MS = 86_400_000;

function daysUntil(target: string, now: string): number | null {
  const targetMs = Date.parse(`${target}T00:00:00Z`);
  const nowMs = Date.parse(now);
  if (Number.isNaN(targetMs) || Number.isNaN(nowMs)) return null;
  return Math.ceil((targetMs - nowMs) / DAY_MS);
}

/**
 * Deterministic, explainable recommendations. No opaque model, no engagement dark patterns.
 * Every recommendation carries a reason code and the data that produced it.
 */
export function buildRecommendations(context: RecommendationContext): Recommendation[] {
  const recommendations: Recommendation[] = [];
  const limit = context.limit ?? 3;

  if (!context.hasDiagnostic) {
    recommendations.push({
      code: "diagnostic",
      priority: 100,
      title: "Take a short diagnostic",
      description:
        "A 15-question diagnostic gives you a starting point by topic. It is optional and takes about 15 minutes.",
      params: { count: 15 },
    });
  }

  if (context.dueReviewCount > 0) {
    recommendations.push({
      code: "spaced_review",
      priority: 95,
      title: "Review questions due today",
      description: `You have ${context.dueReviewCount} question${context.dueReviewCount === 1 ? "" : "s"} scheduled for review.`,
      params: { count: context.dueReviewCount },
    });
  }

  if (context.unreviewedMistakeCount >= 5) {
    recommendations.push({
      code: "review_mistakes",
      priority: 88,
      title: "Work through recent mistakes",
      description: `${context.unreviewedMistakeCount} missed questions are waiting for a second attempt.`,
      params: { count: Math.min(context.unreviewedMistakeCount, 20) },
    });
  }

  const weak = [...context.topics]
    .filter((topic) => topic.attempts >= 3 && topic.accuracy < 65)
    .sort((a, b) => a.accuracy - b.accuracy || a.topicId.localeCompare(b.topicId))
    .slice(0, 2);

  for (const topic of weak) {
    recommendations.push({
      code: "weak_topic",
      priority: 80 + (65 - topic.accuracy) / 10,
      topicId: topic.topicId,
      examSlug: topic.examSlug,
      title: `Practice ${topic.topicName}`,
      description: `Your recent accuracy in ${topic.topicName} is ${topic.accuracy}%. A focused set will help.`,
      params: { accuracy: topic.accuracy, topicName: topic.topicName, count: 10 },
    });
  }

  if (context.weeklyGoalMinutes > 0 && context.weeklyMinutes < context.weeklyGoalMinutes) {
    const remaining = context.weeklyGoalMinutes - context.weeklyMinutes;
    recommendations.push({
      code: "goal_gap",
      priority: 70,
      title: "Move toward this week's goal",
      description: `${Math.round(remaining)} active minutes remain to reach your weekly goal.`,
      params: { minutesRemaining: Math.round(remaining) },
    });
  }

  if (context.targetExamDate) {
    const days = daysUntil(context.targetExamDate, context.now);
    if (days !== null && days >= 0 && days <= 45) {
      recommendations.push({
        code: "exam_countdown",
        priority: 65,
        title: `${days} day${days === 1 ? "" : "s"} until your target date`,
        description: "A timed mock now will help you rehearse pacing under exam conditions.",
        params: { daysUntilExam: days },
      });
    }
  }

  const practised = context.topics.filter((topic) => topic.attempts > 0);
  if (practised.length > 0 && practised.every((topic) => topic.accuracy >= 75)) {
    const strongest = [...practised].sort((a, b) => b.accuracy - a.accuracy)[0];
    if (strongest) {
      recommendations.push({
        code: "keep_momentum",
        priority: 40,
        topicId: strongest.topicId,
        examSlug: strongest.examSlug,
        title: `Keep your ${strongest.topicName} strength sharp`,
        description: "A short mixed set maintains recall without over-practising one topic.",
        params: { accuracy: strongest.accuracy, topicName: strongest.topicName, count: 10 },
      });
    }
  }

  return recommendations
    .sort((a, b) => b.priority - a.priority || a.code.localeCompare(b.code))
    .slice(0, limit);
}
