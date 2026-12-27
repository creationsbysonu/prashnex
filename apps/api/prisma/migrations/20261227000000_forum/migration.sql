-- Exam-scoped discussion threads and replies. Images live in Supabase Storage, not the database.
CREATE TABLE "forum_threads" (
    "id" UUID NOT NULL,
    "examId" UUID NOT NULL,
    "authorId" UUID NOT NULL,
    "title" VARCHAR(140) NOT NULL,
    "body" TEXT NOT NULL,
    "imageKey" VARCHAR(512),
    "imageMime" VARCHAR(40),
    "imageSize" INTEGER,
    "isSolved" BOOLEAN NOT NULL DEFAULT false,
    "lastActivityAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "forum_threads_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "forum_replies" (
    "id" UUID NOT NULL,
    "threadId" UUID NOT NULL,
    "authorId" UUID NOT NULL,
    "body" TEXT NOT NULL,
    "imageKey" VARCHAR(512),
    "imageMime" VARCHAR(40),
    "imageSize" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "forum_replies_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "forum_threads_examId_lastActivityAt_idx" ON "forum_threads"("examId", "lastActivityAt");
CREATE INDEX "forum_threads_lastActivityAt_idx" ON "forum_threads"("lastActivityAt");
CREATE INDEX "forum_replies_threadId_createdAt_idx" ON "forum_replies"("threadId", "createdAt");

ALTER TABLE "forum_threads" ADD CONSTRAINT "forum_threads_examId_fkey" FOREIGN KEY ("examId") REFERENCES "exams"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "forum_threads" ADD CONSTRAINT "forum_threads_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "forum_replies" ADD CONSTRAINT "forum_replies_threadId_fkey" FOREIGN KEY ("threadId") REFERENCES "forum_threads"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "forum_replies" ADD CONSTRAINT "forum_replies_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
