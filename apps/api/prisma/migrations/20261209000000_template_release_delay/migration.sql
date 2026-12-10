-- A DELAYED test needs an actual release moment; default to one day after submission.
ALTER TABLE "test_templates" ADD COLUMN "releaseDelayMinutes" INTEGER NOT NULL DEFAULT 1440;
