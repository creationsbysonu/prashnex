export interface NoticeDto {
  id: string;
  title: string;
  body: string;
  category: "UPDATE" | "BLOG" | "ANNOUNCEMENT" | string;
  status: string;
  pinned: boolean;
  attachmentUrl: string | null;
  attachmentName: string | null;
  attachmentMime: string | null;
  attachmentSize: number | null;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ForumAuthorDto {
  displayName: string;
}

export interface ForumExamDto {
  slug: string;
  name: string;
  nameNe: string | null;
  threadCount: number;
}

export interface ForumExamListDto {
  exams: ForumExamDto[];
  dailyLimit: number;
  remainingToday: number;
}

export interface ForumMyThreadDto {
  id: string;
  exam: { slug: string; name: string; nameNe: string | null };
  title: string;
  excerpt: string;
  hasImage: boolean;
  isSolved: boolean;
  replyCount: number;
  lastActivityAt: string;
  createdAt: string;
}

export interface ForumMyThreadListDto {
  threads: ForumMyThreadDto[];
}

export interface DailyExamDto {
  slug: string;
  name: string;
  nameNe: string | null;
}

export interface DailyExamListDto {
  exams: DailyExamDto[];
  personalized: boolean;
}

export interface DailyQuestionDto {
  id: string;
  difficulty: string;
  stem: string;
  explanation: string;
  correctOptionId: string;
  options: Array<{ id: string; text: string }>;
  saved: { selectedOptionId: string; isCorrect: boolean } | null;
}

export interface DailyQuizDto {
  day: string;
  exam: { slug: string; name: string; nameNe: string | null };
  signedIn: boolean;
  questions: DailyQuestionDto[];
}

export interface DailyResponseResultDto {
  questionId: string;
  selectedOptionId: string;
  isCorrect: boolean;
}

export interface ForumThreadSummaryDto {
  id: string;
  title: string;
  excerpt: string;
  hasImage: boolean;
  isSolved: boolean;
  replyCount: number;
  lastActivityAt: string;
  createdAt: string;
  author: ForumAuthorDto;
}

export interface ForumThreadListDto {
  exam: { slug: string; name: string; nameNe: string | null };
  threads: ForumThreadSummaryDto[];
  page: number;
  pageSize: number;
  total: number;
  hasMore: boolean;
}

export interface ForumReplyDto {
  id: string;
  body: string;
  imageUrl: string | null;
  createdAt: string;
  author: ForumAuthorDto;
  isOwner: boolean;
  likeCount: number;
  dislikeCount: number;
  viewerReaction: "LIKE" | "DISLIKE" | null;
}

export interface ForumReplyReactionDto {
  replyId: string;
  likeCount: number;
  dislikeCount: number;
  viewerReaction: "LIKE" | "DISLIKE" | null;
}

export interface ForumThreadDto {
  id: string;
  exam: { slug: string; name: string; nameNe: string | null };
  title: string;
  body: string;
  imageUrl: string | null;
  isSolved: boolean;
  lastActivityAt: string;
  createdAt: string;
  author: ForumAuthorDto;
  isOwner: boolean;
  replyCount: number;
  replies: ForumReplyDto[];
}

export interface ForumReplyCreatedDto {
  reply: ForumReplyDto;
  lastActivityAt: string;
}

export interface ExamSummaryDto {
  id: string;
  slug: string;
  name: string;
  nameNe: string | null;
  tagline: string | null;
  description: string | null;
  version: string | null;
  questionCount: number;
  topicCount: number;
  mockTestCount?: number;
  uploadedNotesCount?: number;
  languages: string[];
}

export interface RecentNoteDto {
  id: string;
  examSlug: string;
  examName: string;
  subjectSlug: string | null;
  sectionSlug: string | null;
  title: string;
  description: string | null;
  category: string;
  fileName: string;
  mimeType: string;
  size: number;
  url: string;
  createdAt: string;
}

export interface TopicDto {
  id: string;
  slug: string;
  name: string;
  nameNe: string | null;
  questionCount: number;
}

export interface ExamTemplateDto {
  slug: string;
  name: string;
  description: string | null;
  durationMinutes: number;
  questionCount: number;
  releasePolicy: string;
  proctoringSignals: boolean;
}

export interface ExamDetailDto extends Omit<ExamSummaryDto, "version"> {
  descriptionNe: string | null;
  version: string | null;
  totalQuestions: number;
  subjects: Array<{
    slug: string;
    name: string;
    nameNe: string | null;
    sections: Array<{
      slug: string;
      name: string;
      nameNe: string | null;
      topics: TopicDto[];
    }>;
  }>;
  notes?: Array<{
    id: string;
    title: string;
    description: string | null;
    category: string;
    subjectSlug: string | null;
    sectionSlug: string | null;
    fileName: string;
    mimeType: string;
    size: number;
    url: string;
    createdAt: string;
  }>;
  templates: ExamTemplateDto[];
}

export interface NotificationItemDto {
  key: string;
  kind: "notice" | "notes" | "account" | "forum";
  category: string;
  title: string;
  body: string;
  href: string;
  createdAt: string;
  unread: boolean;
}

export interface NotificationFeedDto {
  signedIn: boolean;
  items: NotificationItemDto[];
  unreadCount: number;
}

export interface MeDto {
  id: string;
  email: string;
  emailVerified: boolean;
  displayName: string;
  avatarUrl: string | null;
  roles: string[];
  locale: "en" | "ne";
  theme: "system" | "light" | "dark";
  reduceMotion: boolean;
  analyticsConsent: boolean;
  weeklyGoalMinutes: number;
  onboardingCompleted: boolean;
  exams: Array<{
    slug: string;
    name: string;
    nameNe: string | null;
    isPrimary: boolean;
    targetExamDate: string | null;
  }>;
  currentGoal: { weekStart: string; targetMinutes: number } | null;
}

export interface RecommendationDto {
  code: string;
  priority: number;
  topicId?: string;
  examSlug?: string;
  title: string;
  description: string;
  params: Record<string, number | string | undefined>;
}

export interface DashboardDto {
  learner: { displayName: string; locale: "en" | "ne" };
  exams: Array<{
    slug: string;
    name: string;
    nameNe: string | null;
    isPrimary: boolean;
    targetExamDate: string | null;
    daysUntilTarget: number | null;
  }>;
  streak: { days: number; activeDaysInLast28: number };
  weeklyGoal: { targetMinutes: number; completedMinutes: number; percentage: number };
  totals: {
    attempts: number;
    questionsAttempted: number;
    correct: number;
    incorrect: number;
    skipped: number;
    accuracy: number;
    studyMinutes: number;
  };
  readiness: {
    score: number;
    band: string;
    confidence: string;
    sampleSize: number;
    coverage: number;
    caveats: string[];
    methodology: string;
  };
  weakTopics: Array<{
    topicId: string;
    topicName: string;
    examSlug: string;
    attempts: number;
    accuracy: number;
  }>;
  strongTopics: Array<{
    topicId: string;
    topicName: string;
    examSlug: string;
    attempts: number;
    accuracy: number;
  }>;
  recentAttempts: Array<{
    id: string;
    mode: string;
    template: { name: string; slug: string } | null;
    submittedAt: string | null;
    percentage: number | null;
    accuracy: number | null;
    questions: number;
  }>;
  continueAttempt: {
    id: string;
    mode: string;
    totalQuestions: number;
    answeredQuestions?: number;
    startedAt: string;
    expiresAt: string | null;
  } | null;
  dailyChallenge: {
    enabled: boolean;
    date: string;
    targetQuestions: number;
    attemptId: string | null;
    status: string;
    completed: boolean;
    totalQuestions: number;
    percentage: number | null;
  };
  recommendations: RecommendationDto[];
  dueReviews: number;
  unreviewedMistakes: number;
  mastery: Array<{
    topicId: string;
    topicName: string;
    examSlug: string;
    mastery: number;
    confidence: number;
    sampleSize: number;
    label: string;
  }>;
}

export interface RunnerOption {
  id: string;
  text: string;
  sortOrder: number;
}

export interface QuestionAssetDto {
  id: string;
  url: string | null;
  altText: string;
  width: number | null;
  height: number | null;
}

export interface RunnerQuestion {
  attemptQuestionId: string;
  position: number;
  sectionId: string | null;
  questionId: string;
  publicId: string;
  stem: string;
  language: "en" | "ne";
  difficulty: string;
  kind: "MCQ" | "SPEAKING" | "WRITING";
  prepSeconds: number | null;
  responseSeconds: number | null;
  wordLimit: number | null;
  topic: { id: string; name: string; nameNe: string | null };
  options: RunnerOption[];
  assets: QuestionAssetDto[];
  selectedOptionId: string | null;
  responseText: string | null;
  recordingSeconds: number | null;
  markedForReview: boolean;
  confidence: number | null;
  revision: number;
  bookmarked: boolean;
  note: string | null;
}

export interface AttemptDto {
  id: string;
  mode: string;
  status: "IN_PROGRESS" | "SUBMITTED" | "EXPIRED" | "ABANDONED";
  startedAt: string;
  expiresAt: string | null;
  submittedAt: string | null;
  totalQuestions: number;
  integrityEnabled: boolean;
  template: {
    slug: string;
    name: string;
    durationMinutes: number;
    releasePolicy: string;
    allowResume: boolean;
  } | null;
  sections: Array<{
    id: string;
    name: string;
    instructions: string | null;
    sortOrder: number;
    durationMinutes: number | null;
    questionCount: number;
  }>;
  questions: RunnerQuestion[];
}

export type ToeflSectionKey = "reading" | "listening" | "writing" | "speaking";

export interface ToeflOpenTaskDto {
  attemptQuestionId: string;
  kind: "SPEAKING" | "WRITING";
  label: string;
  selfScore: number | null;
  maxScore: number;
}

export interface ToeflSectionReportDto {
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
  openTasks: ToeflOpenTaskDto[];
}

export interface ToeflReportDto {
  scale: string;
  step: number;
  standard: string;
  validated: boolean;
  validationIssues: string[];
  sections: ToeflSectionReportDto[];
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

export interface ResultDto {
  attemptId: string;
  mode: string;
  status: string;
  submittedAt: string | null;
  template: {
    slug: string;
    name: string;
    durationMinutes: number;
  } | null;
  toefl?: ToeflReportDto | null;
  score: {
    score: number;
    maxScore: number;
    percentage: number;
    accuracy: number;
    correct: number;
    incorrect: number;
    skipped: number;
    markedForReview: number;
    timeSpentSeconds: number;
    percentile: number | null;
    topics: Array<{
      topicId: string;
      topicName: string | null;
      total: number;
      correct: number;
      incorrect: number;
      skipped: number;
      accuracy: number;
    }>;
  };
  reviewAvailable: boolean;
  releasesAt: string | null;
  explanationWithheld: boolean;
  review: Array<{
    attemptQuestionId: string;
    questionId: string;
    position: number;
    publicId: string;
    stem: string;
    explanation: string;
    language: "en" | "ne";
    topic: { id: string; name: string; nameNe: string | null };
    subtopic: string | null;
    difficulty: string;
    kind: "MCQ" | "SPEAKING" | "WRITING";
    selectedOptionId: string | null;
    responseText: string | null;
    recordingSeconds: number | null;
    selfScore: number | null;
    correctOptionId: string | null;
    isCorrect: boolean;
    markedForReview: boolean;
    bookmarked: boolean;
    note: string | null;
    options: Array<{ id: string; text: string; isCorrect: boolean }>;
    assets: QuestionAssetDto[];
    source: {
      title: string;
      url: string | null;
      publisher: string | null;
      year: number | null;
    } | null;
  }>;
}

export interface SavedQuestionDto {
  id: string;
  publicId: string;
  stem: string;
  language: "en" | "ne";
  difficulty: string;
  kind: string;
  topic: { id: string; name: string; nameNe: string | null };
  bookmarkedAt: string | null;
  note: { body: string; updatedAt: string } | null;
}

export interface SavedQuestionsDto {
  questions: SavedQuestionDto[];
  bookmarkedCount: number;
  noteCount: number;
}

export interface VocabWordDto {
  id: string;
  word: string;
  partOfSpeech: string;
  definition: string;
  example: string;
  tip: string | null;
  topic: string | null;
}

export interface VocabExamDto {
  slug: string;
  name: string;
  nameNe: string | null;
  wordCount: number;
}

export interface SessionDto {
  id: string;
  userAgent: string | null;
  createdAt: string;
  lastSeenAt: string;
  expiresAt: string;
  current: boolean;
}
