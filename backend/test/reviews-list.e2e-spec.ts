import request from 'supertest';
import { ReviewStatus } from '../src/generated/prisma/client.js';
import { createTestApp, type TestApp } from './utils/app.js';
import { type CatalogOptions, createCatalogOptions, insertGame } from './utils/catalog.js';
import { resetDatabase } from './utils/database.js';
import { insertReviewBy, reviewsPath, reviewText } from './utils/reviews.js';

interface ReviewPage {
  items: { id: string; username: string; score: number; text: string; approvedAt: string }[];
  total: number;
  page: number;
  pageSize: number;
}

/** El 1 de diciembre de 2026 más `day` días, al mediodía. */
const december = (day: number) => new Date(Date.UTC(2026, 11, day, 12));

describe('Reseñas publicadas de un juego (e2e)', () => {
  let testApp: TestApp;
  let options: CatalogOptions;
  let gameId: string;

  beforeAll(async () => {
    testApp = await createTestApp();
  });

  afterAll(async () => {
    await testApp.app.close();
  });

  beforeEach(async () => {
    await resetDatabase(testApp.prisma);
    options = await createCatalogOptions(testApp.prisma);
    gameId = (await insertGame(testApp.prisma, options, { name: 'Celeste' })).id;
  });

  const list = (query = '') => request(testApp.server).get(`${reviewsPath(gameId)}${query}`);

  it('sin sesión lista solo las aprobadas, de la aprobada más recientemente a la más vieja', async () => {
    await insertReviewBy(testApp.prisma, {
      gameId,
      username: 'madeline',
      score: 95,
      text: reviewText(1),
      status: ReviewStatus.APPROVED,
      createdAt: december(1),
      decidedAt: december(5),
    });
    await insertReviewBy(testApp.prisma, {
      gameId,
      username: 'theo',
      score: 70,
      text: reviewText(2),
      status: ReviewStatus.APPROVED,
      createdAt: december(2),
      decidedAt: december(8),
    });
    await insertReviewBy(testApp.prisma, { gameId, username: 'badeline', score: 10 });
    await insertReviewBy(testApp.prisma, {
      gameId,
      username: 'granny',
      score: 50,
      status: ReviewStatus.REJECTED,
      decidedAt: december(9),
    });

    const response = await list().expect(200);

    const body = response.body as ReviewPage;
    expect(body).toMatchObject({ total: 2, page: 1, pageSize: 10 });
    expect(body.items).toEqual([
      {
        id: expect.any(String) as string,
        username: 'theo',
        score: 70,
        text: reviewText(2),
        approvedAt: december(8).toISOString(),
      },
      {
        id: expect.any(String) as string,
        username: 'madeline',
        score: 95,
        text: reviewText(1),
        approvedAt: december(5).toISOString(),
      },
    ]);
  });

  it('pagina de a 10: la página 2 de 12 trae las 2 más viejas', async () => {
    for (let day = 1; day <= 12; day++) {
      await insertReviewBy(testApp.prisma, {
        gameId,
        username: `jugador${day}`,
        score: 60,
        status: ReviewStatus.APPROVED,
        decidedAt: december(day),
      });
    }

    const response = await list('?page=2').expect(200);

    const body = response.body as ReviewPage;
    expect(body).toMatchObject({ total: 12, page: 2, pageSize: 10 });
    expect(body.items.map(({ username }) => username)).toEqual(['jugador2', 'jugador1']);
  });

  it('no mezcla reseñas de otros juegos', async () => {
    const other = await insertGame(testApp.prisma, options, { name: 'Braid' });
    await insertReviewBy(testApp.prisma, {
      gameId: other.id,
      username: 'tim',
      score: 90,
      status: ReviewStatus.APPROVED,
      decidedAt: december(3),
    });

    const response = await list().expect(200);

    expect(response.body).toMatchObject({ items: [], total: 0 });
  });

  it('una página inválida responde 400', async () => {
    await list('?page=0').expect(400);
  });

  it('un juego dado de baja responde 404', async () => {
    await testApp.prisma.game.update({ where: { id: gameId }, data: { deletedAt: december(9) } });

    await list().expect(404);
  });
});
