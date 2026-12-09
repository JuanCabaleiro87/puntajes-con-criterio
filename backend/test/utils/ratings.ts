import request from 'supertest';
import { QuizStatus, RatingStatus } from '../../src/generated/prisma/client.js';
import { QUIZ_LENGTH } from '../../src/quiz/quiz-rules.js';
import type { PrismaService } from '../../src/prisma/prisma.service.js';
import type { TestApp } from './app.js';

export const ratingPath = (gameId: string) => `/api/games/${gameId}/rating`;

/** El id del usuario de una cookie de sesión. */
export async function userIdOf(testApp: TestApp, cookie: string): Promise<string> {
  const response = await request(testApp.server)
    .get('/api/auth/me')
    .set('Cookie', cookie)
    .expect(200);
  return (response.body as { id: string }).id;
}

/** Deja aprobado el quiz del usuario en el juego, sin pasar por la API. */
export async function passQuiz(prisma: PrismaService, userId: string, gameId: string) {
  const finishedAt = new Date('2026-12-01T12:00:00Z');
  await prisma.quizAttempt.create({
    data: {
      userId,
      gameId,
      status: QuizStatus.PASSED,
      currentPosition: QUIZ_LENGTH,
      startedAt: finishedAt,
      finishedAt,
    },
  });
}

/** Guarda una calificación publicada directamente en la base. */
export function insertRating(
  prisma: PrismaService,
  data: { userId: string; gameId: string; score: number; createdAt?: Date },
) {
  return prisma.rating.create({
    data: {
      status: RatingStatus.PUBLISHED,
      createdAt: new Date('2026-12-02T12:00:00Z'),
      ...data,
    },
  });
}
