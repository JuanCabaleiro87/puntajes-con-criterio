import type { PrismaService } from '../../src/prisma/prisma.service.js';

/** Vacía las tablas de la base de tests. Se llama en el beforeEach de cada e2e que toca la base. */
export async function resetDatabase(prisma: PrismaService): Promise<void> {
  await prisma.$executeRawUnsafe(
    'TRUNCATE TABLE "reviews", "ratings", "quiz_attempt_questions", "quiz_attempts", "users", "games", "genres", "platforms" RESTART IDENTITY CASCADE',
  );
}
