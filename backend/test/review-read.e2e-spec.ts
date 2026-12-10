import request from 'supertest';
import { ReviewStatus, Role } from '../src/generated/prisma/client.js';
import { createTestApp, type TestApp } from './utils/app.js';
import { signInAs } from './utils/auth.js';
import { type CatalogOptions, createCatalogOptions, insertGame } from './utils/catalog.js';
import { resetDatabase } from './utils/database.js';
import { insertRating, userIdOf } from './utils/ratings.js';
import { insertReview, reviewPath } from './utils/reviews.js';

describe('Reseña propia (e2e)', () => {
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

  /** Un usuario que calificó un juego, con su cookie y su calificación. */
  async function ratedGame() {
    const cookie = await signInAs(testApp, Role.USER);
    const game = await insertGame(testApp.prisma, options, { name: 'Celeste' });
    const userId = await userIdOf(testApp, cookie);
    const rating = await insertRating(testApp.prisma, { userId, gameId: game.id, score: 85 });
    return { cookie, game, rating };
  }

  const myReview = (gameId: string, cookie: string) =>
    request(testApp.server).get(reviewPath(gameId)).set('Cookie', cookie);

  it('sin sesión responde 401', async () => {
    const game = await insertGame(testApp.prisma, options, { name: 'Celeste' });

    await request(testApp.server).get(reviewPath(game.id)).expect(401);
  });

  it('un juego que no existe o fue dado de baja responde 404', async () => {
    const cookie = await signInAs(testApp, Role.USER);
    const deleted = await insertGame(testApp.prisma, options, {
      name: 'Celeste',
      deletedAt: new Date('2026-12-01T00:00:00Z'),
    });

    await myReview('6f1c3a52-8d2e-4b7a-9c1f-2e3d4a5b6c7d', cookie).expect(404);
    await myReview(deleted.id, cookie).expect(404);
  });

  it('sin reseña responde NONE', async () => {
    const { cookie, game } = await ratedGame();

    const response = await myReview(game.id, cookie).expect(200);

    expect(response.body).toEqual({ status: 'NONE' });
  });

  it('con una pendiente devuelve su estado, su texto y su fecha', async () => {
    const { cookie, game, rating } = await ratedGame();
    await insertReview(testApp.prisma, {
      ratingId: rating.id,
      text: 'Un plataformas exigente y precioso.',
      createdAt: new Date('2026-12-04T09:00:00Z'),
    });

    const response = await myReview(game.id, cookie).expect(200);

    expect(response.body).toEqual({
      status: 'PENDING',
      text: 'Un plataformas exigente y precioso.',
      createdAt: '2026-12-04T09:00:00.000Z',
    });
  });

  it('devuelve la última, y si fue rechazada incluye el motivo', async () => {
    const { cookie, game, rating } = await ratedGame();
    await insertReview(testApp.prisma, {
      ratingId: rating.id,
      text: 'Primera versión de la reseña.',
      status: ReviewStatus.REJECTED,
      rejectionReason: 'Tiene spoilers del final.',
      createdAt: new Date('2026-12-02T09:00:00Z'),
    });
    await insertReview(testApp.prisma, {
      ratingId: rating.id,
      text: 'Segunda versión, sin spoilers.',
      status: ReviewStatus.REJECTED,
      rejectionReason: 'Ahora es demasiado vaga.',
      createdAt: new Date('2026-12-05T09:00:00Z'),
    });

    const response = await myReview(game.id, cookie).expect(200);

    expect(response.body).toEqual({
      status: 'REJECTED',
      text: 'Segunda versión, sin spoilers.',
      rejectionReason: 'Ahora es demasiado vaga.',
      createdAt: '2026-12-05T09:00:00.000Z',
    });
  });

  it('no muestra la reseña de otro usuario', async () => {
    const { game, rating } = await ratedGame();
    await insertReview(testApp.prisma, { ratingId: rating.id });
    const otherCookie = await signInAs(testApp, Role.USER);

    const response = await myReview(game.id, otherCookie).expect(200);

    expect(response.body).toEqual({ status: 'NONE' });
  });
});
