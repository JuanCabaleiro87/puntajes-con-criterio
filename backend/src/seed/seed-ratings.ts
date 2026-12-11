import type { PasswordHasher } from '../auth/password-hasher.js';
import { normalizeGameName } from '../games/game-limits.js';
import { type PrismaClient, RatingStatus, Role } from '../generated/prisma/client.js';
import { lockActiveGame, refreshGameAverage } from '../ratings/game-average.js';
import { DEMO_RATED_AT, DEMO_RATINGS, DEMO_USERNAMES } from './data/ratings.js';
import type { SeedEnv } from './seed-users.js';

const PASSWORD_VAR = 'SEED_USER_PASSWORD';

/**
 * Crea los usuarios de ejemplo (con la contraseña del usuario común) y sus calificaciones
 * publicadas, y recalcula el promedio de cada juego. Se puede correr más de una vez: no toca la
 * contraseña de un usuario que ya existe, ni le crea otra calificación a quien ya tiene una
 * vigente en ese juego.
 */
export async function seedRatings(
  prisma: PrismaClient,
  hasher: Pick<PasswordHasher, 'hash'>,
  env: SeedEnv,
): Promise<void> {
  const password = env[PASSWORD_VAR];
  if (!password) throw new Error(`Faltan variables de entorno para el seed: ${PASSWORD_VAR}.`);
  const passwordHash = await hasher.hash(password);

  const userIds: string[] = [];
  for (const username of DEMO_USERNAMES) {
    const user = await prisma.user.upsert({
      where: { username },
      update: {},
      create: { username, role: Role.USER, passwordHash },
      select: { id: true },
    });
    userIds.push(user.id);
  }

  for (const { game: name, scores } of DEMO_RATINGS) {
    const game = await prisma.game.findFirst({
      where: { normalizedName: normalizeGameName(name), deletedAt: null },
      select: { id: true },
    });
    if (!game) continue;

    await prisma.$transaction(async (tx) => {
      await lockActiveGame(tx, game.id);
      for (const [index, score] of scores.entries()) {
        const userId = userIds[index];
        const current = await tx.rating.findFirst({
          where: {
            userId,
            gameId: game.id,
            status: { in: [RatingStatus.PUBLISHED, RatingStatus.IN_REVIEW] },
          },
          select: { id: true },
        });
        if (current) continue;
        await tx.rating.create({
          data: {
            userId,
            gameId: game.id,
            score,
            status: RatingStatus.PUBLISHED,
            createdAt: DEMO_RATED_AT,
          },
        });
      }
      await refreshGameAverage(tx, game.id);
    });
  }
}
