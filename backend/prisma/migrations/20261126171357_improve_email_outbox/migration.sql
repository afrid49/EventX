/*
  Warnings:

  - A unique constraint covering the columns `[lockToken]` on the table `EmailOutbox` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterEnum
ALTER TYPE "EmailStatus" ADD VALUE 'PROCESSING';

-- DropIndex
DROP INDEX "EmailOutbox_status_idx";

-- AlterTable
ALTER TABLE "EmailOutbox" ADD COLUMN     "lockToken" TEXT,
ADD COLUMN     "lockedAt" TIMESTAMP(3),
ADD COLUMN     "nextAttemptAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- CreateIndex
CREATE UNIQUE INDEX "EmailOutbox_lockToken_key" ON "EmailOutbox"("lockToken");

-- CreateIndex
CREATE INDEX "EmailOutbox_status_nextAttemptAt_createdAt_idx" ON "EmailOutbox"("status", "nextAttemptAt", "createdAt");

-- CreateIndex
CREATE INDEX "EmailOutbox_lockedAt_idx" ON "EmailOutbox"("lockedAt");
