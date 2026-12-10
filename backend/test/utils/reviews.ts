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
      text: reviewText(),
      status: ReviewStatus.PENDING,
      createdAt: new Date('2026-12-03T12:00:00Z'),
      ...data,
    },
  });
}
