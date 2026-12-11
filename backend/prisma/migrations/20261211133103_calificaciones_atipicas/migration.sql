-- DropIndex
DROP INDEX "ratings_userId_gameId_key";

-- AlterTable
ALTER TABLE "ratings" ADD COLUMN     "decidedAt" TIMESTAMP(3),
ADD COLUMN     "decidedById" UUID,
ADD COLUMN     "justification" VARCHAR(500),
ADD COLUMN     "rejectionReason" VARCHAR(500);

-- CreateIndex
CREATE UNIQUE INDEX "ratings_userId_gameId_key" ON "ratings"("userId", "gameId") WHERE (status = ANY (ARRAY['PUBLISHED'::"RatingStatus", 'IN_REVIEW'::"RatingStatus"]));

-- AddForeignKey
ALTER TABLE "ratings" ADD CONSTRAINT "ratings_decidedById_fkey" FOREIGN KEY ("decidedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

