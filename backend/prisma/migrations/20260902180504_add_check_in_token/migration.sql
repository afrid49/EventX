/*
  Warnings:

  - A unique constraint covering the columns `[checkInToken]` on the table `Registration` will be added. If there are existing duplicate values, this will fail.
  - The required column `checkInToken` was added to the `Registration` table with a prisma-level default value. This is not possible if the table is not empty. Please add this column as optional, then populate it before making it required.

*/
-- AlterTable
ALTER TABLE "Registration" ADD COLUMN     "checkInToken" TEXT NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "Registration_checkInToken_key" ON "Registration"("checkInToken");
