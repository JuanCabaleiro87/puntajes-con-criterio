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

interface InsertQuizAttempt {
  userId: string;
  gameId: string;
  status: QuizStatus;
  finishedAt: Date;
}

/** Guarda un intento de quiz terminado (o en curso) del usuario en el juego, sin pasar por la API. */
export async function insertQuizAttempt(
  prisma: PrismaService,
  { userId, gameId, status, finishedAt }: InsertQuizAttempt,
) {
  await prisma.quizAttempt.create({
    data: {
      userId,
      gameId,
      status,
      currentPosition: QUIZ_LENGTH,
      startedAt: finishedAt,
      finishedAt: status === QuizStatus.IN_PROGRESS ? null : finishedAt,
    },
  });
}

/** Deja aprobado el quiz del usuario en el juego, sin pasar por la API. */
export function passQuiz(prisma: PrismaService, userId: string, gameId: string) {
  return insertQuizAttempt(prisma, {
    userId,
    gameId,
    status: QuizStatus.PASSED,
    finishedAt: new Date('2026-12-01T12:00:00Z'),
  });
}

interface InsertRating {
  userId: string;
  gameId: string;
  score: number;
  createdAt?: Date;
  status?: RatingStatus;
  justification?: string;
  rejectionReason?: string;
}

/** Guarda una calificación directamente en la base: por defecto, publicada. */
export function insertRating(prisma: PrismaService, data: InsertRating) {
  return prisma.rating.create({
    data: {
      status: RatingStatus.PUBLISHED,
      createdAt: new Date('2026-12-02T12:00:00Z'),
      ...data,
    },
  });
}
