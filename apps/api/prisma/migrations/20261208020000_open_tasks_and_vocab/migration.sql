-- CreateEnum
CREATE TYPE "QuestionKind" AS ENUM ('MCQ', 'SPEAKING', 'WRITING');

-- AlterTable
ALTER TABLE "questions"
  ADD COLUMN "kind" "QuestionKind" NOT NULL DEFAULT 'MCQ',
  ADD COLUMN "prepSeconds" INTEGER,
  ADD COLUMN "responseSeconds" INTEGER,
  ADD COLUMN "wordLimit" INTEGER;

-- AlterTable
ALTER TABLE "attempt_answers"
  ADD COLUMN "responseText" TEXT,
  ADD COLUMN "recordingSeconds" INTEGER;

-- CreateTable
CREATE TABLE "vocab_entries" (
  "id" UUID NOT NULL,
  "examId" UUID NOT NULL,
  "word" VARCHAR(80) NOT NULL,
  "partOfSpeech" VARCHAR(24) NOT NULL,
  "definition" TEXT NOT NULL,
  "example" TEXT NOT NULL,
  "tip" TEXT,
  "topic" VARCHAR(80),
  "sortOrder" INTEGER NOT NULL DEFAULT 0,

  CONSTRAINT "vocab_entries_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "vocab_entries_examId_word_key" ON "vocab_entries"("examId", "word");

-- CreateIndex
CREATE INDEX "vocab_entries_examId_sortOrder_idx" ON "vocab_entries"("examId", "sortOrder");

-- AddForeignKey
ALTER TABLE "vocab_entries"
  ADD CONSTRAINT "vocab_entries_examId_fkey"
  FOREIGN KEY ("examId") REFERENCES "exams"("id") ON DELETE CASCADE ON UPDATE CASCADE;
