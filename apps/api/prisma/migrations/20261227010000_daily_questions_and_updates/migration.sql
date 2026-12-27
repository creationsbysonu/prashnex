-- Daily question answers, update email subscribers, and notification links.
ALTER TABLE "notifications" ADD COLUMN "href" VARCHAR(512);

CREATE TABLE "daily_question_responses" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "questionId" UUID NOT NULL,
    "day" VARCHAR(10) NOT NULL,
    "selectedOptionId" UUID NOT NULL,
    "isCorrect" BOOLEAN NOT NULL,
    "answeredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "daily_question_responses_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "update_subscribers" (
    "id" UUID NOT NULL,
    "email" VARCHAR(254) NOT NULL,
    "emailNormalized" VARCHAR(254) NOT NULL,
    "examSlug" VARCHAR(64) NOT NULL,
    "locale" VARCHAR(8) NOT NULL DEFAULT 'en',
    "unsubscribeToken" VARCHAR(64) NOT NULL,
    "lastSentDay" VARCHAR(10),
    "unsubscribedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "update_subscribers_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "daily_question_responses_userId_questionId_day_key" ON "daily_question_responses"("userId", "questionId", "day");
CREATE INDEX "daily_question_responses_userId_day_idx" ON "daily_question_responses"("userId", "day");
CREATE UNIQUE INDEX "update_subscribers_emailNormalized_key" ON "update_subscribers"("emailNormalized");
CREATE UNIQUE INDEX "update_subscribers_unsubscribeToken_key" ON "update_subscribers"("unsubscribeToken");
CREATE INDEX "update_subscribers_unsubscribedAt_examSlug_idx" ON "update_subscribers"("unsubscribedAt", "examSlug");

ALTER TABLE "daily_question_responses" ADD CONSTRAINT "daily_question_responses_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "daily_question_responses" ADD CONSTRAINT "daily_question_responses_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "questions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
