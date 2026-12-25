-- TOEFL speaking and writing open responses are graded on the ETS 0–5 task rubric.
-- The learner records a rubric score after submission so the four section bands and the
-- overall 1–6 band can be produced.
ALTER TABLE "attempt_answers"
  ADD COLUMN "selfScore" INTEGER,
  ADD COLUMN "selfScoredAt" TIMESTAMP(3);
