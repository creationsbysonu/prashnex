-- CreateEnum
CREATE TYPE "DonationProvider" AS ENUM ('ESEWA', 'KHALTI', 'CONNECTIPS', 'STRIPE');

-- CreateEnum
CREATE TYPE "DonationStatus" AS ENUM ('PENDING', 'COMPLETED', 'FAILED', 'CANCELLED');

-- CreateTable
CREATE TABLE "donations" (
    "id" UUID NOT NULL,
    "userId" UUID,
    "provider" "DonationProvider" NOT NULL,
    "status" "DonationStatus" NOT NULL DEFAULT 'PENDING',
    "amountNpr" INTEGER NOT NULL,
    "currency" VARCHAR(3) NOT NULL DEFAULT 'NPR',
    "providerRef" VARCHAR(120) NOT NULL,
    "providerSessionId" VARCHAR(160),
    "providerTxnId" VARCHAR(160),
    "locale" VARCHAR(8) NOT NULL DEFAULT 'en',
    "verifiedAt" TIMESTAMP(3),
    "failedReason" VARCHAR(200),
    "providerResponse" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "donations_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "donations_providerRef_key" ON "donations"("providerRef");

-- CreateIndex
CREATE INDEX "donations_provider_status_createdAt_idx" ON "donations"("provider", "status", "createdAt");

-- CreateIndex
CREATE INDEX "donations_createdAt_idx" ON "donations"("createdAt");

-- AddForeignKey
ALTER TABLE "donations" ADD CONSTRAINT "donations_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
