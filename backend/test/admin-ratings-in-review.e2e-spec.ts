import request from 'supertest';
import { RatingStatus, Role } from '../src/generated/prisma/client.js';
import { createTestApp, type TestApp } from './utils/app.js';
import { signInAs } from './utils/auth.js';
import { type CatalogOptions, createCatalogOptions, insertGame } from './utils/catalog.js';
import { resetDatabase } from './utils/database.js';
import { insertPublishedRatings, insertRating, insertRatingBy, userIdOf } from './utils/ratings.js';

const IN_REVIEW_PATH = '/api/admin/ratings/in-review';

interface InReviewPage {
  items: {
    id: string;
    game: { id: string; name: string; averageScore: number | null; ratingCount: number };
    username: string;
    score: number;
    justification: string;
    createdAt: string;
    mine: boolean;
  }[];
  total: number;
  page: number;
  pageSize: number;
}

const december = (day: number) => new Date(Date.UTC(2026, 11, day, 12));

describe('Calificaciones en revisión para moderar (e2e)', () => {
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

  const inReview = (query = '', cookie = adminCookie) =>
    request(testApp.server).get(`${IN_REVIEW_PATH}${query}`).set('Cookie', cookie);

  it('sin sesión responde 401 y con rol USER, 403', async () => {
    await request(testApp.server).get(IN_REVIEW_PATH).expect(401);
    await inReview('', await signInAs(testApp, Role.USER)).expect(403);
  });

  it('lista las en revisión de la más vieja a la más nueva, con el promedio actual del juego', async () => {
    const game = await insertGame(testApp.prisma, options, { name: 'Celeste' });
    await insertPublishedRatings(testApp.prisma, game.id, [80, 82, 84, 81, 83]);
    await insertRatingBy(testApp.prisma, {
      gameId: game.id,
      username: 'theo',
      score: 15,
      justification: 'Justificación de theo, bien larga.',
      createdAt: december(6),
    });
    await insertRatingBy(testApp.prisma, {
      gameId: game.id,
      username: 'madeline',
      score: 20,
      justification: 'Justificación de madeline, bien larga.',
      createdAt: december(2),
    });
    await insertRatingBy(testApp.prisma, {
      gameId: game.id,
      username: 'granny',
      score: 10,
      status: RatingStatus.REJECTED,
    });

    const response = await inReview().expect(200);

    const body = response.body as InReviewPage;
    expect(body).toMatchObject({ total: 2, page: 1, pageSize: 20 });
    const gameSummary = { id: game.id, name: 'Celeste', averageScore: 82, ratingCount: 5 };
    expect(body.items).toEqual([
      {
        id: expect.any(String) as string,
        game: gameSummary,
        username: 'madeline',
        score: 20,
        justification: 'Justificación de madeline, bien larga.',
        createdAt: december(2).toISOString(),
        mine: false,
      },
      {
        id: expect.any(String) as string,
        game: gameSummary,
        username: 'theo',
        score: 15,
        justification: 'Justificación de theo, bien larga.',
        createdAt: december(6).toISOString(),
        mine: false,
      },
    ]);
  });

  it('no muestra ni cuenta las de juegos dados de baja', async () => {
    const deleted = await insertGame(testApp.prisma, options, {
      name: 'Celeste',
      deletedAt: december(9),
    });
    await insertRatingBy(testApp.prisma, { gameId: deleted.id, username: 'theo', score: 15 });

    const response = await inReview().expect(200);

    expect(response.body).toMatchObject({ items: [], total: 0 });
  });

  it('marca como propias las calificaciones del admin que pide el listado', async () => {
    const game = await insertGame(testApp.prisma, options, { name: 'Celeste' });
    await insertRating(testApp.prisma, {
      userId: await userIdOf(testApp, adminCookie),
      gameId: game.id,
      score: 15,
      status: RatingStatus.IN_REVIEW,
      justification: 'La mía, que la decide otro admin.',
    });

    const response = await inReview().expect(200);

    expect((response.body as InReviewPage).items).toEqual([
      expect.objectContaining({ mine: true }),
    ]);
  });

  it('pagina de a 20', async () => {
    const game = await insertGame(testApp.prisma, options, { name: 'Celeste' });
    for (let day = 1; day <= 21; day++) {
      await insertRatingBy(testApp.prisma, {
        gameId: game.id,
        username: `jugador${day}`,
        score: 15,
        createdAt: december(day),
      });
    }

    const response = await inReview('?page=2').expect(200);

    const body = response.body as InReviewPage;
    expect(body).toMatchObject({ total: 21, page: 2, pageSize: 20 });
    expect(body.items.map(({ username }) => username)).toEqual(['jugador21']);
  });
});
