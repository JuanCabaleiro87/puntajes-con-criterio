import request from 'supertest';
import { ReviewStatus, Role } from '../src/generated/prisma/client.js';
import { createTestApp, type TestApp } from './utils/app.js';
import { signInAs } from './utils/auth.js';
import { type CatalogOptions, createCatalogOptions, insertGame } from './utils/catalog.js';
import { resetDatabase } from './utils/database.js';
import { insertRating, userIdOf } from './utils/ratings.js';
import { insertReview, insertReviewBy, reviewText } from './utils/reviews.js';

const PENDING_PATH = '/api/admin/reviews/pending';

interface PendingPage {
  items: {
    id: string;
    game: { id: string; name: string };
    username: string;
    score: number;
    text: string;
    createdAt: string;
    mine: boolean;
  }[];
  total: number;
  page: number;
  pageSize: number;
}

const december = (day: number) => new Date(Date.UTC(2026, 11, day, 12));

describe('Reseñas pendientes para moderar (e2e)', () => {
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

  const pending = (query = '', cookie = adminCookie) =>
    request(testApp.server).get(`${PENDING_PATH}${query}`).set('Cookie', cookie);

  it('sin sesión responde 401 y con rol USER, 403', async () => {
    await request(testApp.server).get(PENDING_PATH).expect(401);
    await pending('', await signInAs(testApp, Role.USER)).expect(403);
  });

  it('lista las pendientes de la más vieja a la más nueva, con el juego, el autor y el puntaje', async () => {
    const game = await insertGame(testApp.prisma, options, { name: 'Celeste' });
    await insertReviewBy(testApp.prisma, {
      gameId: game.id,
      username: 'theo',
      score: 70,
      text: reviewText(2),
      createdAt: december(6),
    });
    await insertReviewBy(testApp.prisma, {
      gameId: game.id,
      username: 'madeline',
      score: 95,
      text: reviewText(1),
      createdAt: december(2),
    });
    await insertReviewBy(testApp.prisma, {
      gameId: game.id,
      username: 'granny',
      score: 50,
      status: ReviewStatus.APPROVED,
      decidedAt: december(7),
    });

    const response = await pending().expect(200);

    const body = response.body as PendingPage;
    expect(body).toMatchObject({ total: 2, page: 1, pageSize: 20 });
    expect(body.items).toEqual([
      {
        id: expect.any(String) as string,
        game: { id: game.id, name: 'Celeste' },
        username: 'madeline',
        score: 95,
        text: reviewText(1),
        createdAt: december(2).toISOString(),
        mine: false,
      },
      {
        id: expect.any(String) as string,
        game: { id: game.id, name: 'Celeste' },
        username: 'theo',
        score: 70,
        text: reviewText(2),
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
    await insertReviewBy(testApp.prisma, { gameId: deleted.id, username: 'theo', score: 70 });

    const response = await pending().expect(200);

    expect(response.body).toMatchObject({ items: [], total: 0 });
  });

  it('marca como propias las reseñas del admin que pide el listado', async () => {
    const game = await insertGame(testApp.prisma, options, { name: 'Celeste' });
    const userId = await userIdOf(testApp, adminCookie);
    const rating = await insertRating(testApp.prisma, { userId, gameId: game.id, score: 80 });
    await insertReview(testApp.prisma, { ratingId: rating.id });

    const response = await pending().expect(200);

    expect((response.body as PendingPage).items).toEqual([expect.objectContaining({ mine: true })]);
  });

  it('pagina de a 20', async () => {
    const game = await insertGame(testApp.prisma, options, { name: 'Celeste' });
    for (let day = 1; day <= 21; day++) {
      await insertReviewBy(testApp.prisma, {
        gameId: game.id,
        username: `jugador${day}`,
        score: 60,
        createdAt: december(day),
      });
    }

    const response = await pending('?page=2').expect(200);

    const body = response.body as PendingPage;
    expect(body).toMatchObject({ total: 21, page: 2, pageSize: 20 });
    expect(body.items.map(({ username }) => username)).toEqual(['jugador21']);
  });
});
