import request from 'supertest';
import { RatingStatus, ReviewStatus, Role } from '../src/generated/prisma/client.js';
import { createTestApp, type TestApp } from './utils/app.js';
import { signInAs } from './utils/auth.js';
import { type CatalogOptions, createCatalogOptions, insertGame } from './utils/catalog.js';
import { resetDatabase } from './utils/database.js';
import { insertRating, userIdOf } from './utils/ratings.js';
import { insertReview, reviewPath, reviewText } from './utils/reviews.js';

const NOW = new Date('2026-12-10T15:00:00Z');

describe('Escribir una reseña (e2e)', () => {
  let testApp: TestApp;
  let options: CatalogOptions;

  beforeAll(async () => {
    testApp = await createTestApp({ now: NOW });
  });

  afterAll(async () => {
    await testApp.app.close();
  });

  beforeEach(async () => {
    await resetDatabase(testApp.prisma);
    options = await createCatalogOptions(testApp.prisma);
  });

  /** Un usuario con el rol pedido que ya calificó un juego. */
  async function ratedGame(role: Role = Role.USER) {
    const cookie = await signInAs(testApp, role);
    const game = await insertGame(testApp.prisma, options, { name: 'Celeste' });
    const userId = await userIdOf(testApp, cookie);
    const rating = await insertRating(testApp.prisma, { userId, gameId: game.id, score: 85 });
    return { cookie, game, rating };
  }

  const write = (gameId: string, cookie: string, body: object) =>
    request(testApp.server).post(reviewPath(gameId)).set('Cookie', cookie).send(body);

  const reviewsOf = (gameId: string) =>
    testApp.prisma.review.findMany({ where: { rating: { gameId } } });

  it('sin sesión responde 401', async () => {
    const game = await insertGame(testApp.prisma, options, { name: 'Celeste' });

    await request(testApp.server)
      .post(reviewPath(game.id))
      .send({ text: reviewText() })
      .expect(401);
  });

  it.each([Role.USER, Role.ADMIN])(
    'quien calificó (rol %s) deja una reseña pendiente con la fecha del reloj',
    async (role) => {
      const { cookie, game } = await ratedGame(role);

      const response = await write(game.id, cookie, { text: reviewText() }).expect(201);

      expect(response.body).toEqual({
        status: 'PENDING',
        text: reviewText(),
        createdAt: NOW.toISOString(),
      });
    },
  );

  it('sin haber calificado responde 403', async () => {
    const cookie = await signInAs(testApp, Role.USER);
    const game = await insertGame(testApp.prisma, options, { name: 'Celeste' });

    await write(game.id, cookie, { text: reviewText() }).expect(403);

    expect(await reviewsOf(game.id)).toHaveLength(0);
  });

  it.each([RatingStatus.IN_REVIEW, RatingStatus.REJECTED])(
    'con la calificación %s responde 403',
    async (status) => {
      const cookie = await signInAs(testApp, Role.USER);
      const game = await insertGame(testApp.prisma, options, { name: 'Celeste' });
      await insertRating(testApp.prisma, {
        userId: await userIdOf(testApp, cookie),
        gameId: game.id,
        score: 15,
        status,
      });

      await write(game.id, cookie, { text: reviewText() }).expect(403);

      expect(await reviewsOf(game.id)).toHaveLength(0);
    },
  );

  it('con una rechazada y una publicada después, la reseña queda en la publicada', async () => {
    const cookie = await signInAs(testApp, Role.USER);
    const game = await insertGame(testApp.prisma, options, { name: 'Celeste' });
    const userId = await userIdOf(testApp, cookie);
    await insertRating(testApp.prisma, {
      userId,
      gameId: game.id,
      score: 15,
      status: RatingStatus.REJECTED,
      createdAt: new Date('2026-12-01T12:00:00Z'),
    });
    const published = await insertRating(testApp.prisma, {
      userId,
      gameId: game.id,
      score: 80,
      createdAt: new Date('2026-12-02T12:00:00Z'),
    });

    await write(game.id, cookie, { text: reviewText() }).expect(201);

    expect(await reviewsOf(game.id)).toEqual([expect.objectContaining({ ratingId: published.id })]);
  });

  it('guarda el texto sin los espacios de los extremos', async () => {
    const { cookie, game } = await ratedGame();

    await write(game.id, cookie, { text: `  ${reviewText()}\n ` }).expect(201);

    const [saved] = await reviewsOf(game.id);
    expect(saved.text).toBe(reviewText());
  });

  it.each([
    ['10 caracteres', 'x'.repeat(10)],
    ['1000 caracteres', 'x'.repeat(1000)],
  ])('acepta una reseña de %s', async (_, text) => {
    const { cookie, game } = await ratedGame();

    await write(game.id, cookie, { text }).expect(201);
  });

  it.each([
    ['corta después de quitar los espacios', { text: '   ok   ' }],
    ['de 1001 caracteres', { text: 'x'.repeat(1001) }],
    ['que no es texto', { text: 12345678901 }],
    ['sin texto', {}],
  ])('rechaza con 400 una reseña %s', async (_, body) => {
    const { cookie, game } = await ratedGame();

    await write(game.id, cookie, body).expect(400);

    expect(await reviewsOf(game.id)).toHaveLength(0);
  });

  it('un juego dado de baja responde 404', async () => {
    const { cookie, game } = await ratedGame();
    await testApp.prisma.game.update({ where: { id: game.id }, data: { deletedAt: NOW } });

    await write(game.id, cookie, { text: reviewText() }).expect(404);
  });

  it.each([ReviewStatus.PENDING, ReviewStatus.APPROVED])(
    'con una reseña %s, otra responde 409',
    async (status) => {
      const { cookie, game, rating } = await ratedGame();
      await insertReview(testApp.prisma, { ratingId: rating.id, status });

      await write(game.id, cookie, { text: reviewText(2) }).expect(409);

      expect(await reviewsOf(game.id)).toHaveLength(1);
    },
  );

  it('después de un rechazo puede escribir otra, y la rechazada queda guardada', async () => {
    const { cookie, game, rating } = await ratedGame();
    await insertReview(testApp.prisma, {
      ratingId: rating.id,
      status: ReviewStatus.REJECTED,
      rejectionReason: 'Tiene spoilers del final.',
    });

    await write(game.id, cookie, { text: reviewText(2) }).expect(201);

    const statuses = (await reviewsOf(game.id))
      .map(({ status }) => status)
      .sort((a, b) => a.localeCompare(b));
    expect(statuses).toEqual([ReviewStatus.PENDING, ReviewStatus.REJECTED]);
  });
});
