-- CreateEnum
CREATE TYPE "QuizStatus" AS ENUM ('IN_PROGRESS', 'PASSED', 'FAILED', 'DISCARDED');

-- AlterTable
ALTER TABLE "questions" ADD COLUMN     "version" INTEGER NOT NULL DEFAULT 1;

-- CreateTable
CREATE TABLE "quiz_attempts" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "gameId" UUID NOT NULL,
    "status" "QuizStatus" NOT NULL,
    "currentPosition" INTEGER NOT NULL,
    "startedAt" TIMESTAMP(3) NOT NULL,
    "finishedAt" TIMESTAMP(3),

    CONSTRAINT "quiz_attempts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "quiz_attempt_questions" (
    "attemptId" UUID NOT NULL,
    "position" INTEGER NOT NULL,
    "questionId" UUID,
    "questionVersion" INTEGER NOT NULL,
    "optionOrder" INTEGER[],

    CONSTRAINT "quiz_attempt_questions_pkey" PRIMARY KEY ("attemptId","position")
);

-- CreateIndex
CREATE INDEX "quiz_attempts_userId_gameId_idx" ON "quiz_attempts"("userId", "gameId");

-- CreateIndex
CREATE UNIQUE INDEX "quiz_attempts_userId_gameId_key" ON "quiz_attempts"("userId", "gameId") WHERE ("status" = 'IN_PROGRESS');

-- CreateIndex
CREATE INDEX "quiz_attempt_questions_questionId_idx" ON "quiz_attempt_questions"("questionId");

-- AddForeignKey
ALTER TABLE "quiz_attempts" ADD CONSTRAINT "quiz_attempts_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quiz_attempts" ADD CONSTRAINT "quiz_attempts_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "games"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quiz_attempt_questions" ADD CONSTRAINT "quiz_attempt_questions_attemptId_fkey" FOREIGN KEY ("attemptId") REFERENCES "quiz_attempts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quiz_attempt_questions" ADD CONSTRAINT "quiz_attempt_questions_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "questions"("id") ON DELETE SET NULL ON UPDATE CASCADE;
