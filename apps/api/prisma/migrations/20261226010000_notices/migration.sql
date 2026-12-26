-- Admin-published notices, blogs and website updates, with an optional attachment.
CREATE TYPE "NoticeStatus" AS ENUM ('DRAFT', 'PUBLISHED');

CREATE TABLE "notices" (
    "id" UUID NOT NULL,
    "title" VARCHAR(200) NOT NULL,
    "body" TEXT NOT NULL,
    "category" VARCHAR(40) NOT NULL DEFAULT 'UPDATE',
    "status" "NoticeStatus" NOT NULL DEFAULT 'PUBLISHED',
    "pinned" BOOLEAN NOT NULL DEFAULT false,
    "attachmentKey" VARCHAR(512),
    "attachmentName" VARCHAR(255),
    "attachmentMime" VARCHAR(100),
    "attachmentSize" INTEGER,
    "authorId" UUID,
    "publishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "notices_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "notices_status_publishedAt_idx" ON "notices"("status", "publishedAt");

ALTER TABLE "notices" ADD CONSTRAINT "notices_authorId_fkey"
    FOREIGN KEY ("authorId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
