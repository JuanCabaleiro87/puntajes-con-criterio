import request from 'supertest';
import { createTestApp, type TestApp } from './utils/app.js';
import { type CatalogOptions, createCatalogOptions, insertGame } from './utils/catalog.js';
import { resetDatabase } from './utils/database.js';

const QUESTION_FIELDS = ['questions', 'options', 'correctOption', 'text'];

/** Busca en todo el JSON alguna clave que delate el banco de preguntas. */
function leakedQuestionFields(body: unknown): string[] {
  const keys = new Set<string>();
  JSON.stringify(body, (key, value: unknown) => {
    keys.add(key);
    return value;
  });
  return QUESTION_FIELDS.filter((field) => keys.has(field));
}

describe('Detalle público de un juego (e2e)', () => {
  let testApp: TestApp;
  let options: CatalogOptions;

  beforeAll(async () => {
    testApp = await createTestApp();
  });

  afterAll(async () => {
    await testApp.app.close();
  });

  beforeEach(async () => {
    await resetDatabase(testApp.prisma);
    options = await createCatalogOptions(testApp.prisma);
  });

  it('sin sesión devuelve todos los datos públicos del juego', async () => {
    const game = await insertGame(testApp.prisma, options, { name: 'Celeste', year: 2018 });

    const response = await request(testApp.server).get(`/api/games/${game.id}`).expect(200);

    expect(response.body).toEqual({
      id: game.id,
      name: 'Celeste',
      year: 2018,
      description: game.description,
      imageUrl: game.imageUrl,
      genres: [{ id: options.genreIds[0], name: 'RPG' }],
      platforms: [{ id: options.platformIds[0], name: 'SNES' }],
      averageScore: null,
      ratingCount: 0,
    });
  });

  it('responde 404 si el juego no existe', async () => {
    await request(testApp.server).get(`/api/games/${crypto.randomUUID()}`).expect(404);
  });

  it('responde 404 si el juego fue dado de baja', async () => {
    const game = await insertGame(testApp.prisma, options, {
      name: 'Borrado',
      deletedAt: new Date(),
    });

    await request(testApp.server).get(`/api/games/${game.id}`).expect(404);
  });

  it('responde 404 si el id no es un uuid', async () => {
    await request(testApp.server).get('/api/games/no-es-un-uuid').expect(404);
  });

  it('ni el detalle ni el listado revelan las preguntas', async () => {
    const game = await insertGame(testApp.prisma, options, { name: 'Doom' });

    const detail = await request(testApp.server).get(`/api/games/${game.id}`).expect(200);
    const list = await request(testApp.server).get('/api/games').expect(200);

    expect(leakedQuestionFields(detail.body)).toEqual([]);
    expect(leakedQuestionFields(list.body)).toEqual([]);
  });
});
