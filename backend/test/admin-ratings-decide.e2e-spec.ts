import request from 'supertest';
import { RatingStatus, Role } from '../src/generated/prisma/client.js';
import { createTestApp, type TestApp } from './utils/app.js';
import { signInAs } from './utils/auth.js';
import { type CatalogOptions, createCatalogOptions, insertGame } from './utils/catalog.js';
import { resetDatabase } from './utils/database.js';
import { insertPublishedRatings, insertRating, ratingPath, userIdOf } from './utils/ratings.js';
import { reviewPath, reviewText } from './utils/reviews.js';

const NOW = new Date('2026-12-10T15:00:00Z');
const REASON = 'Eso habla de tu PC, no del juego.';
/** Cinco calificaciones publicadas con promedio 80. */
const FIVE_AROUND_80 = [78, 79, 80, 81, 82];

const approvePath = (id: string) => `/api/admin/ratings/${id}/approve`;
const rejectPath = (id: string) => `/api/admin/ratings/${id}/reject`;

describe('Aprobar y rechazar calificaciones atípicas (e2e)', () => {
  let testApp: TestApp;
  let options: CatalogOptions;
  let adminCookie: string;

  beforeAll(async () => {
    testApp = await createTestApp({ now: NOW });
  });

  afterAll(async () => {
    await testApp.app.close();
  });

  beforeEach(async () => {
    await resetDatabase(testApp.prisma);
    options = await createCatalogOptions(testApp.prisma);
    adminCookie = await signInAs(testApp, Role.ADMIN);
  });

  /** Un juego con 5 publicadas de promedio 80 y un 20 en revisión del autor dado. */
  async function ratingInReview(authorCookie?: string) {
    const cookie = authorCookie ?? (await signInAs(testApp, Role.USER));
    const game = await insertGame(testApp.prisma, options, { name: 'Celeste' });
    await insertPublishedRatings(testApp.prisma, game.id, FIVE_AROUND_80);
    const rating = await insertRating(testApp.prisma, {
      userId: await userIdOf(testApp, cookie),
      gameId: game.id,
      score: 20,
      status: RatingStatus.IN_REVIEW,
      justification: 'Se cuelga cada dos por tres.',
    });
    return { authorCookie: cookie, game, rating };
  }

  const approve = (id: string, cookie = adminCookie) =>
    request(testApp.server).post(approvePath(id)).set('Cookie', cookie);
  const reject = (id: string, body: object, cookie = adminCookie) =>
    request(testApp.server).post(rejectPath(id)).set('Cookie', cookie).send(body);
  const saved = (id: string) => testApp.prisma.rating.findUniqueOrThrow({ where: { id } });
  const gameScore = (id: string) =>
    testApp.prisma.game.findUniqueOrThrow({
      where: { id },
      select: { averageScore: true, ratingCount: true },
    });

  it('un usuario común no puede decidir: 403', async () => {
    const { authorCookie, rating } = await ratingInReview();

    await approve(rating.id, authorCookie).expect(403);
    await reject(rating.id, { reason: REASON }, authorCookie).expect(403);
  });

  it('aprobar la publica, recalcula el promedio y guarda quién la decidió y cuándo', async () => {
    const { authorCookie, game, rating } = await ratingInReview();

    const response = await approve(rating.id).expect(200);

    expect(response.body).toEqual({ status: 'PUBLISHED' });
    expect(await gameScore(game.id)).toEqual({ averageScore: 70, ratingCount: 6 });
    expect(await saved(rating.id)).toMatchObject({
      status: RatingStatus.PUBLISHED,
      decidedAt: NOW,
      decidedById: await userIdOf(testApp, adminCookie),
    });
    await request(testApp.server)
      .post(reviewPath(game.id))
      .set('Cookie', authorCookie)
      .send({ text: reviewText() })
      .expect(201);
  });

  it('rechazar guarda el motivo sin los espacios de los extremos, y el autor lo ve', async () => {
    const { authorCookie, game, rating } = await ratingInReview();

    const response = await reject(rating.id, { reason: `  ${REASON}  ` }).expect(200);

    expect(response.body).toEqual({ status: 'REJECTED' });
    expect(await gameScore(game.id)).toEqual({ averageScore: 80, ratingCount: 5 });
    expect(await saved(rating.id)).toMatchObject({
      status: RatingStatus.REJECTED,
      rejectionReason: REASON,
      decidedAt: NOW,
    });
    const mine = await request(testApp.server)
      .get(ratingPath(game.id))
      .set('Cookie', authorCookie)
      .expect(200);
    expect(mine.body).toMatchObject({ status: 'REJECTED', rejectionReason: REASON });
  });

  it.each([
    ['corto', { reason: 'no' }],
    ['de 501 caracteres', { reason: 'x'.repeat(501) }],
    ['ausente', {}],
  ])('un motivo %s responde 400 y la calificación sigue en revisión', async (_, body) => {
    const { rating } = await ratingInReview();

    await reject(rating.id, body).expect(400);

    expect((await saved(rating.id)).status).toBe(RatingStatus.IN_REVIEW);
  });

  it('nadie decide sobre lo propio, pero otro admin sí puede', async () => {
    const { rating } = await ratingInReview(adminCookie);

    await approve(rating.id).expect(403);
    await reject(rating.id, { reason: REASON }).expect(403);
    expect((await saved(rating.id)).status).toBe(RatingStatus.IN_REVIEW);

    await approve(rating.id, await signInAs(testApp, Role.ADMIN)).expect(200);
  });

  it('una calificación ya decidida responde 409 y no cambia', async () => {
    const { rating } = await ratingInReview();
    await approve(rating.id).expect(200);

    await reject(rating.id, { reason: REASON }).expect(409);
    await approve(rating.id).expect(409);

    expect((await saved(rating.id)).status).toBe(RatingStatus.PUBLISHED);
  });

  it.each([
    ['no existe', '6f1c3a52-8d2e-4b7a-9c1f-2e3d4a5b6c7d'],
    ['tiene un id que no es UUID', 'no-es-un-uuid'],
  ])('una calificación que %s responde 404', async (_, id) => {
    await approve(id).expect(404);
    await reject(id, { reason: REASON }).expect(404);
  });

  it('una calificación de un juego dado de baja responde 404 y sigue en revisión', async () => {
    const { game, rating } = await ratingInReview();
    await testApp.prisma.game.update({
      where: { id: game.id },
      data: { deletedAt: new Date('2026-12-09T12:00:00Z') },
    });

    await approve(rating.id).expect(404);
    await reject(rating.id, { reason: REASON }).expect(404);

    expect((await saved(rating.id)).status).toBe(RatingStatus.IN_REVIEW);
  });
});
