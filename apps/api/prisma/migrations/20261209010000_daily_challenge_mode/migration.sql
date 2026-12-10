-- Daily challenge runs are recorded as their own attempt mode so the surface can
-- find today's run without inferring it from timing.
ALTER TYPE "AttemptMode" ADD VALUE IF NOT EXISTS 'DAILY';
