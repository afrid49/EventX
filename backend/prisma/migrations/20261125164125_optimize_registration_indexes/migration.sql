-- DropIndex
DROP INDEX "Registration_checkInToken_idx";

-- CreateIndex
CREATE INDEX "Registration_eventId_deletedAt_idx" ON "Registration"("eventId", "deletedAt");

-- CreateIndex
CREATE INDEX "Registration_userId_deletedAt_idx" ON "Registration"("userId", "deletedAt");
