import request from 'supertest';
import { Role } from '../src/generated/prisma/client.js';
import { createTestApp, type TestApp } from './utils/app.js';
import { signInAs } from './utils/auth.js';
import {
  type CatalogOptions,
  createCatalogOptions,
  insertGame,
  validGamePayload,
} from './utils/catalog.js';
import { resetDatabase } from './utils/database.js';

/** Los datos editables de un juego: el alta sin las preguntas. */
function validGameData(options: CatalogOptions, overrides: Record<string, unknown> = {}) {
  const { questions: _questions, ...data } = validGamePayload(options, overrides);
  return data;
}

describe('Edición de un juego (e2e)', () => {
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

  const update = (id: string, body: object, cookie = adminCookie) =>
    request(testApp.server).put(`/api/admin/games/${id}`).set('Cookie', cookie).send(body);

  it('un administrador edita los datos y el catálogo público los refleja', async () => {
    const game = await insertGame(testApp.prisma, options, { name: 'Celeste', year: 2018 });
    const data = validGameData(options, {
      name: 'Celeste',
      year: 2018,
      description: 'Una montaña, una escaladora y mucha ansiedad.',
      platformIds: [options.platformIds[1], options.platformIds[2]],
    });

    const response = await update(game.id, data).expect(200);

    expect(response.body).toMatchObject({
      id: game.id,
      description: 'Una montaña, una escaladora y mucha ansiedad.',
      platforms: [
        { id: options.platformIds[2], name: 'Otra' },
        { id: options.platformIds[1], name: 'PC' },
      ],
    });
    const publicDetail = await request(testApp.server).get(`/api/games/${game.id}`).expect(200);
    expect(publicDetail.body).toEqual(response.body);
  });

  it('no toca las preguntas del juego', async () => {
    const game = await insertGame(testApp.prisma, options, { name: 'Doom' });

    await update(game.id, validGameData(options)).expect(200);

    expect(await testApp.prisma.question.count({ where: { gameId: game.id } })).toBe(3);
  });

  it.each<[string, Record<string, unknown>]>([
    ['un nombre vacío', { name: '' }],
    ['un año no entero', { year: 1998.5 }],
    ['sin plataformas', { platformIds: [] }],
    ['un género inexistente', { genreIds: [9999] }],
    ['preguntas, que no se editan por acá', { questions: [] }],
  ])('rechaza con 400 %s', async (_case, overrides) => {
    const game = await insertGame(testApp.prisma, options, { name: 'Doom' });

    await update(game.id, { ...validGameData(options), ...overrides }).expect(400);
  });

  it('responde 409 si choca con otro juego activo', async () => {
    await insertGame(testApp.prisma, options, { name: 'Doom', year: 1993 });
    const game = await insertGame(testApp.prisma, options, { name: 'Quake', year: 1996 });

    await update(game.id, validGameData(options, { name: 'doom', year: 1993 })).expect(409);
  });

  it('permite guardar sin cambiar el nombre ni el año', async () => {
    const game = await insertGame(testApp.prisma, options, { name: 'Doom', year: 1993 });

    await update(game.id, validGameData(options, { name: 'Doom', year: 1993 })).expect(200);
  });

  it('responde 404 si el juego no existe o fue dado de baja', async () => {
    const deleted = await insertGame(testApp.prisma, options, {
      name: 'Borrado',
      deletedAt: new Date(),
    });

    await update(crypto.randomUUID(), validGameData(options)).expect(404);
    await update(deleted.id, validGameData(options)).expect(404);
  });

  it('un usuario común recibe 403', async () => {
    const game = await insertGame(testApp.prisma, options, { name: 'Doom' });
    const userCookie = await signInAs(testApp, Role.USER);

    await update(game.id, validGameData(options), userCookie).expect(403);
  });
});
