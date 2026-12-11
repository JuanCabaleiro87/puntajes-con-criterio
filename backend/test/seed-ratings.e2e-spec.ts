import { faker } from '@faker-js/faker';
import request from 'supertest';
import { PasswordHasher } from '../src/auth/password-hasher.js';
import { normalizeGameName } from '../src/games/game-limits.js';
import { RatingStatus, Role } from '../src/generated/prisma/client.js';
import { seedCatalog } from '../src/seed/seed-catalog.js';
import { seedRatings } from '../src/seed/seed-ratings.js';
import type { SeedEnv } from '../src/seed/seed-users.js';
import { createTestApp, type TestApp } from './utils/app.js';
import { resetDatabase } from './utils/database.js';
import { insertRating } from './utils/ratings.js';

const DEMO_USERNAMES = ['jugador2', 'jugador3', 'jugador4', 'jugador5', 'jugador6'];

describe('Seed de calificaciones de ejemplo (e2e)', () => {
  let testApp: TestApp;
  let hasher: PasswordHasher;
  let env: SeedEnv;

  beforeAll(async () => {
    testApp = await createTestApp();
    hasher = testApp.app.get(PasswordHasher);
  });

  afterAll(async () => {
    await testApp.app.close();
  });

  beforeEach(async () => {
    await resetDatabase(testApp.prisma);
    await seedCatalog(testApp.prisma);
    env = { SEED_USER_PASSWORD: faker.internet.password({ length: 12 }) };
  });

  const gameNamed = (name: string) =>
    testApp.prisma.game.findFirstOrThrow({
      where: { normalizedName: normalizeGameName(name), deletedAt: null },
      select: { id: true, averageScore: true, ratingCount: true },
    });

  const scores = async () => ({
    celeste: await gameNamed('Celeste'),
    hollowKnight: await gameNamed('Hollow Knight'),
    doom: await gameNamed('Doom'),
  });

  it('crea jugador2 a jugador6, que inician sesión con la contraseña del usuario común', async () => {
    await seedRatings(testApp.prisma, hasher, env);

    for (const username of DEMO_USERNAMES) {
      const response = await request(testApp.server)
        .post('/api/auth/login')
        .send({ username, password: env.SEED_USER_PASSWORD })
        .expect(200);
      expect(response.body).toMatchObject({ username, role: Role.USER });
    }
  });

  it('carga 5 calificaciones publicadas en Celeste, Hollow Knight y Doom, con sus promedios', async () => {
    await seedRatings(testApp.prisma, hasher, env);

    const { celeste, hollowKnight, doom } = await scores();
    expect(celeste).toMatchObject({ ratingCount: 5 });
    expect(celeste.averageScore).toBeCloseTo(88.4);
    expect(hollowKnight).toMatchObject({ ratingCount: 5 });
    expect(hollowKnight.averageScore).toBeCloseTo(91.4);
    expect(doom).toMatchObject({ averageScore: 80, ratingCount: 5 });
    expect(
      await testApp.prisma.rating.count({ where: { status: { not: RatingStatus.PUBLISHED } } }),
    ).toBe(0);
  });

  it('se puede correr dos veces sin duplicar usuarios ni calificaciones', async () => {
    await seedRatings(testApp.prisma, hasher, env);
    const before = await scores();

    await seedRatings(testApp.prisma, hasher, env);

    expect(await testApp.prisma.user.count()).toBe(DEMO_USERNAMES.length);
    expect(await testApp.prisma.rating.count()).toBe(15);
    expect(await scores()).toEqual(before);
  });

  it('no le crea otra calificación a un usuario de ejemplo que ya calificó ese juego', async () => {
    const existingDemoUser = await testApp.prisma.user.create({
      data: { username: 'jugador2', passwordHash: await hasher.hash('otra-contraseña') },
    });
    const celesteId = (await gameNamed('Celeste')).id;
    await insertRating(testApp.prisma, {
      userId: existingDemoUser.id,
      gameId: celesteId,
      score: 40,
    });

    await seedRatings(testApp.prisma, hasher, env);

    const celeste = await gameNamed('Celeste');
    expect(celeste.ratingCount).toBe(5);
    // El 88 de jugador2 no se carga: queda su 40 con los demás (92, 85, 90 y 87).
    expect(celeste.averageScore).toBeCloseTo((40 + 92 + 85 + 90 + 87) / 5);
  });

  it('sin SEED_USER_PASSWORD falla nombrando la variable y no crea nada', async () => {
    await expect(seedRatings(testApp.prisma, hasher, {})).rejects.toThrow('SEED_USER_PASSWORD');

    expect(await testApp.prisma.user.count()).toBe(0);
    expect(await testApp.prisma.rating.count()).toBe(0);
  });
});
