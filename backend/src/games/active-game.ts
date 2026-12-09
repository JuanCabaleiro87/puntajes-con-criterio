import { NotFoundException } from '@nestjs/common';
import { isUUID } from 'class-validator';
import type { PrismaService } from '../prisma/prisma.service.js';

export const GAME_NOT_FOUND = 'No existe ese juego.';

/** 404 si el juego no existe, fue dado de baja o el id ni siquiera es un UUID. */
export async function assertActiveGame(prisma: PrismaService, gameId: string): Promise<void> {
  const exists =
    isUUID(gameId) && (await prisma.game.count({ where: { id: gameId, deletedAt: null } })) > 0;
  if (!exists) throw new NotFoundException(GAME_NOT_FOUND);
}
