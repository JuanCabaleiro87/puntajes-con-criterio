import { faker } from '@faker-js/faker';
import type { PrismaService } from '../../src/prisma/prisma.service.js';

export interface CatalogOptions {
  genreIds: number[];
  platformIds: number[];
}

/** Carga algunos géneros y plataformas, como haría el seed, y devuelve sus ids. */
export async function createCatalogOptions(prisma: PrismaService): Promise<CatalogOptions> {
  const genres = await prisma.genre.createManyAndReturn({
    data: [{ name: 'RPG' }, { name: 'Acción' }, { name: 'Otro' }],
  });
  const platforms = await prisma.platform.createManyAndReturn({
    data: [{ name: 'SNES' }, { name: 'PC' }, { name: 'Otra' }],
  });
  return { genreIds: genres.map(({ id }) => id), platformIds: platforms.map(({ id }) => id) };
}

export interface QuestionPayload {
  text: string;
  options: string[];
  correctOption: number;
}

/** Una pregunta válida con cuatro opciones distintas. */
export function validQuestion(): QuestionPayload {
  return {
    text: `${faker.lorem.sentence()}?`,
    options: faker.helpers.uniqueArray(() => faker.lorem.words(3), 4),
    correctOption: faker.number.int({ min: 0, max: 3 }),
  };
}

/** Datos válidos para el alta de un juego, con tres preguntas. */
export function validGamePayload(options: CatalogOptions, overrides: Record<string, unknown> = {}) {
  return {
    name: faker.commerce.productName(),
    year: faker.number.int({ min: 1970, max: 2020 }),
    description: faker.lorem.sentence(),
    imageUrl: faker.image.url(),
    genreIds: [options.genreIds[0]],
    platformIds: [options.platformIds[0]],
    questions: [validQuestion(), validQuestion(), validQuestion()],
    ...overrides,
  };
}

/** Crea un juego activo directo en la base, sin pasar por la API. */
export async function insertGame(
  prisma: PrismaService,
  options: CatalogOptions,
  data: {
    name: string;
    year?: number;
    deletedAt?: Date;
    averageScore?: number;
    ratingCount?: number;
  },
) {
  return prisma.game.create({
    data: {
      name: data.name,
      normalizedName: data.name.trim().toLowerCase(),
      year: data.year ?? 2000,
      description: faker.lorem.sentence(),
      imageUrl: faker.image.url(),
      deletedAt: data.deletedAt,
      averageScore: data.averageScore,
      ratingCount: data.ratingCount,
      genres: { connect: [{ id: options.genreIds[0] }] },
      platforms: { connect: [{ id: options.platformIds[0] }] },
      questions: { create: [validQuestion(), validQuestion(), validQuestion()] },
    },
  });
}
