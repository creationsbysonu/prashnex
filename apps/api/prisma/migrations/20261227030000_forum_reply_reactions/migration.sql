-- CreateEnum
CREATE TYPE "ForumReactionType" AS ENUM ('LIKE', 'DISLIKE');

-- CreateTable
CREATE TABLE "forum_reply_reactions" (
    "id" UUID NOT NULL,
    "replyId" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "value" "ForumReactionType" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "forum_reply_reactions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "forum_reply_reactions_replyId_userId_key" ON "forum_reply_reactions"("replyId", "userId");

-- CreateIndex
CREATE INDEX "forum_reply_reactions_replyId_value_idx" ON "forum_reply_reactions"("replyId", "value");

-- CreateIndex
CREATE INDEX "forum_reply_reactions_userId_idx" ON "forum_reply_reactions"("userId");

-- AddForeignKey
ALTER TABLE "forum_reply_reactions" ADD CONSTRAINT "forum_reply_reactions_replyId_fkey" FOREIGN KEY ("replyId") REFERENCES "forum_replies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "forum_reply_reactions" ADD CONSTRAINT "forum_reply_reactions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
