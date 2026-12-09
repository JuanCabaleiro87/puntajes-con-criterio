import request from 'supertest';
import { Role } from '../src/generated/prisma/client.js';
import { createTestApp, type TestApp } from './utils/app.js';
import { signInAs } from './utils/auth.js';
import { type CatalogOptions, createCatalogOptions, validGamePayload } from './utils/catalog.js';
import { resetDatabase } from './utils/database.js';

describe('Alta de juegos (e2e)', () => {
  let testApp: TestApp;
  let options: CatalogOptions;
  let adminCookie: string;

  beforeAll(async () => {
    testApp = await createTestApp();
  });

  afterAll(async () => {
    await testApp.app.close();
  });

  beforeEach(async () => {
    await resetDatabase(testApp.prisma);
    options = await createCatalogOptions(testApp.prisma);
    adminCookie = await signInAs(testApp, Role.ADMIN);
  });

  const createGame = (cookie: string, body: object) =>
    request(testApp.server).post('/api/admin/games').set('Cookie', cookie).send(body);

  it('un administrador crea un juego con tres preguntas', async () => {
    const payload = validGamePayload(options, {
      name: '  Chrono Trigger  ',
      year: 1995,
      genreIds: [options.genreIds[0], options.genreIds[1]],
    });

    const response = await createGame(adminCookie, payload).expect(201);

    expect(response.body).toEqual({
      id: expect.any(String) as string,
      name: 'Chrono Trigger',
      year: 1995,
      description: payload.description,
      imageUrl: payload.imageUrl,
      genres: [
        { id: options.genreIds[1], name: 'Acción' },
        { id: options.genreIds[0], name: 'RPG' },
      ],
      platforms: [{ id: options.platformIds[0], name: 'SNES' }],
      averageScore: null,
      ratingCount: 0,
    });
    const { id } = response.body as { id: string };
    const saved = await testApp.prisma.game.findUniqueOrThrow({
      where: { id },
      include: { questions: true },
    });
    expect(saved.normalizedName).toBe('chrono trigger');
    expect(saved.questions).toHaveLength(3);
    expect(
      saved.questions.map(({ text, options, correctOption }) => ({ text, options, correctOption })),
    ).toEqual(expect.arrayContaining(payload.questions));
  });

  it('un usuario común recibe 403 y no se crea nada', async () => {
    const userCookie = await signInAs(testApp, Role.USER);

    await createGame(userCookie, validGamePayload(options)).expect(403);

    expect(await testApp.prisma.game.count()).toBe(0);
  });
});
