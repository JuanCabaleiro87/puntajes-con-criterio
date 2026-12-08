import type { PrismaClient } from '../generated/prisma/client.js';
import { normalizeGameName } from '../games/game-limits.js';
import { SEED_GAMES } from './data/games.js';
import { GENRES } from './data/genres.js';
import { PLATFORMS } from './data/platforms.js';

type CatalogClient = Pick<PrismaClient, 'genre' | 'platform' | 'game'>;

/**
 * Carga los géneros, las plataformas y los juegos de ejemplo. Se puede correr más de una vez:
 * no duplica nada, y un juego de ejemplo que ya existe no se toca, así no se pisa lo que haya
 * editado un administrador.
 */
export async function seedCatalog(prisma: CatalogClient): Promise<void> {
  await prisma.genre.createMany({
    data: GENRES.map((name) => ({ name })),
    skipDuplicates: true,
  });
  await prisma.platform.createMany({
    data: PLATFORMS.map((name) => ({ name })),
    skipDuplicates: true,
  });

  for (const game of SEED_GAMES) {
    const normalizedName = normalizeGameName(game.name);
    const existing = await prisma.game.findFirst({
      where: { normalizedName, year: game.year, deletedAt: null },
      select: { id: true },
    });
    if (existing) continue;

    await prisma.game.create({
      data: {
        name: game.name,
        normalizedName,
        year: game.year,
        description: game.description,
        imageUrl: game.imageUrl,
        genres: { connect: game.genres.map((name) => ({ name })) },
        platforms: { connect: game.platforms.map((name) => ({ name })) },
        questions: { create: game.questions },
      },
    });
  }
}
