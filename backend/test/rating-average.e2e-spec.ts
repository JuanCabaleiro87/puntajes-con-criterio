import request from 'supertest';
import { Role } from '../src/generated/prisma/client.js';
import { createTestApp, type TestApp } from './utils/app.js';
import { signInAs } from './utils/auth.js';
import { createCatalogOptions, insertGame } from './utils/catalog.js';
import { resetDatabase } from './utils/database.js';
import { passQuiz, ratingPath, userIdOf } from './utils/ratings.js';

interface ScoredGame {
  id: string;
  averageScore: number | null;
  ratingCount: number;
}

describe('Promedio publicado de un juego (e2e)', () => {
  let testApp: TestApp;
  let gameId: string;

  beforeAll(async () => {
    testApp = await createTestApp();
  });

  afterAll(async () => {
    await testApp.app.close();
  });

  beforeEach(async () => {
    await resetDatabase(testApp.prisma);
    const options = await createCatalogOptions(testApp.prisma);
    gameId = (await insertGame(testApp.prisma, options, { name: 'Celeste' })).id;
  });

  /** Un usuario nuevo aprueba el quiz y califica el juego por la API. */
  async function rateAsNewUser(score: number): Promise<void> {
    const cookie = await signInAs(testApp, Role.USER);
    await passQuiz(testApp.prisma, await userIdOf(testApp, cookie), gameId);
    await request(testApp.server)
      .post(ratingPath(gameId))
      .set('Cookie', cookie)
      .send({ score })
      .expect(201);
  }

  async function detail(): Promise<ScoredGame> {
    const response = await request(testApp.server).get(`/api/games/${gameId}`).expect(200);
    return response.body as ScoredGame;
  }

  async function listed(): Promise<ScoredGame | undefined> {
    const response = await request(testApp.server).get('/api/games').expect(200);
    return (response.body as { items: ScoredGame[] }).items.find(({ id }) => id === gameId);
  }

  it('después de la primera calificación, el detalle y el listado informan su puntaje y 1', async () => {
    await rateAsNewUser(80);

    const expected = { averageScore: 80, ratingCount: 1 };
    expect(await detail()).toMatchObject(expected);
    expect(await listed()).toMatchObject(expected);
  });

  it('con varias calificaciones informa el promedio exacto, sin redondear', async () => {
    await rateAsNewUser(70);
    await rateAsNewUser(71);
    await rateAsNewUser(76);

    const game = await detail();
    expect(game.ratingCount).toBe(3);
    expect(game.averageScore).toBeCloseTo(72.333, 3);
  });
});
