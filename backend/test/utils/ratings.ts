import request from 'supertest';
import { QuizStatus, RatingStatus } from '../../src/generated/prisma/client.js';
import { QUIZ_LENGTH } from '../../src/quiz/quiz-rules.js';
import type { PrismaService } from '../../src/prisma/prisma.service.js';
import type { TestApp } from './app.js';
import { lockActiveGame, refreshGameAverage } from '../../src/ratings/game-average.js';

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
      ...data,
      status: data.status ?? RatingStatus.PUBLISHED,
      createdAt: data.createdAt ?? new Date('2026-12-02T12:00:00Z'),
    },
  });
}

/**
 * Crea un usuario por puntaje, cada uno con su calificación publicada en el juego, y deja
 * actualizados el promedio y la cantidad del juego, como si hubieran calificado por la API.
 */
export async function insertPublishedRatings(
  prisma: PrismaService,
  gameId: string,
  scores: number[],
) {
  for (const [index, score] of scores.entries()) {
    const user = await prisma.user.create({
      data: { username: `otro_${index + 1}`, passwordHash: 'sin-uso-en-estos-tests' },
    });
    await insertRating(prisma, { userId: user.id, gameId, score });
  }
  await prisma.$transaction(async (tx) => {
    await lockActiveGame(tx, gameId);
    await refreshGameAverage(tx, gameId);
  });
}

interface InsertRatingBy {
  gameId: string;
  username: string;
  score: number;
  status?: RatingStatus;
  justification?: string;
  createdAt?: Date;
}

/** Crea un usuario con su calificación en el juego (por defecto, en revisión), directo en la base. */
export async function insertRatingBy(prisma: PrismaService, data: InsertRatingBy) {
  const user = await prisma.user.create({
    data: { username: data.username, passwordHash: 'sin-uso-en-estos-tests' },
  });
  return insertRating(prisma, {
    userId: user.id,
    gameId: data.gameId,
    score: data.score,
    status: data.status ?? RatingStatus.IN_REVIEW,
    justification: data.justification ?? 'Lo jugué entero y no me gustó nada.',
    createdAt: data.createdAt,
  });
}
