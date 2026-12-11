import { NotFoundException } from '@nestjs/common';
import { GAME_NOT_FOUND } from '../games/active-game.js';
import { type Prisma, RatingStatus } from '../generated/prisma/client.js';
import type { OtherRatings } from './rating-rules.js';

/**
 * Bloquea la fila de un juego activo hasta el final de la transacción, o responde 404. Así las
 * escrituras de calificaciones del mismo juego se serializan y el recálculo las ve a todas.
 */
export async function lockActiveGame(tx: Prisma.TransactionClient, gameId: string) {
  const locked = await tx.$queryRaw<{ id: string }[]>`
    SELECT id FROM games WHERE id = ${gameId}::uuid AND "deletedAt" IS NULL FOR UPDATE`;
  if (locked.length === 0) throw new NotFoundException(GAME_NOT_FOUND);
}

/** El promedio exacto y la cantidad de las calificaciones publicadas del juego. */
export async function publishedRatings(
  tx: Prisma.TransactionClient,
  gameId: string,
): Promise<OtherRatings> {
  const published = await tx.rating.aggregate({
    where: { gameId, status: RatingStatus.PUBLISHED },
    _avg: { score: true },
    _count: true,
  });
  return { average: published._avg.score, count: published._count };
}

/**
 * Recalcula el promedio y la cantidad de calificaciones publicadas del juego desde las filas. Es
 * lo único que escribe `averageScore` y `ratingCount`: llamarlo dentro de la transacción que
 * cambió las calificaciones, con el juego bloqueado por `lockActiveGame`.
 */
export async function refreshGameAverage(
  tx: Prisma.TransactionClient,
  gameId: string,
): Promise<void> {
  const { average, count } = await publishedRatings(tx, gameId);
  await tx.game.update({
    where: { id: gameId },
    data: { averageScore: average, ratingCount: count },
  });
}
