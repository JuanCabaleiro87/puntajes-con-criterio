import { ReviewStatus } from '../../src/generated/prisma/client.js';
import type { PrismaService } from '../../src/prisma/prisma.service.js';

export const reviewPath = (gameId: string) => `/api/games/${gameId}/review`;
export const reviewsPath = (gameId: string) => `/api/games/${gameId}/reviews`;

/** Un texto de reseña válido, reconocible por su número. */
export const reviewText = (index = 1) => `Reseña número ${index}: me encantó, lo recomiendo.`;

interface InsertReview {
  ratingId: string;
  text?: string;
  status?: ReviewStatus;
  createdAt?: Date;
  rejectionReason?: string;
  decidedAt?: Date;
  decidedById?: string;
}

/** Guarda una reseña directamente en la base (por defecto pendiente). */
export function insertReview(prisma: PrismaService, data: InsertReview) {
  return prisma.review.create({
    data: {
      ...data,
      text: data.text ?? reviewText(),
      status: data.status ?? ReviewStatus.PENDING,
      createdAt: data.createdAt ?? new Date('2026-12-03T12:00:00Z'),
    },
  });
}

interface InsertReviewBy {
  gameId: string;
  username: string;
  score: number;
  status?: ReviewStatus;
  text?: string;
  createdAt?: Date;
  decidedAt?: Date;
}

/**
 * Crea un usuario con su calificación y su reseña en el juego, todo directo en la base.
 * Devuelve la reseña. Útil para armar listados con varios autores.
 */
export async function insertReviewBy(prisma: PrismaService, data: InsertReviewBy) {
  const user = await prisma.user.create({
    data: { username: data.username, passwordHash: 'sin-uso-en-estos-tests' },
  });
  const rating = await prisma.rating.create({
    data: {
      userId: user.id,
      gameId: data.gameId,
      score: data.score,
      status: 'PUBLISHED',
      createdAt: new Date('2026-12-01T12:00:00Z'),
    },
  });
  return insertReview(prisma, {
    ratingId: rating.id,
    text: data.text,
    status: data.status,
    createdAt: data.createdAt,
    decidedAt: data.decidedAt,
  });
}
