import request from 'supertest';
import { ReviewStatus, Role } from '../src/generated/prisma/client.js';
import { createTestApp, type TestApp } from './utils/app.js';
import { signInAs } from './utils/auth.js';
import { type CatalogOptions, createCatalogOptions, insertGame } from './utils/catalog.js';
import { resetDatabase } from './utils/database.js';
import { insertRating, userIdOf } from './utils/ratings.js';
import { insertReview, reviewPath, reviewsPath } from './utils/reviews.js';

const NOW = new Date('2026-12-10T15:00:00Z');
const REASON = 'Contiene spoilers del final.';

const approvePath = (id: string) => `/api/admin/reviews/${id}/approve`;
const rejectPath = (id: string) => `/api/admin/reviews/${id}/reject`;

describe('Aprobar y rechazar reseñas (e2e)', () => {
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

  /** Una reseña pendiente del autor con la cookie dada (por defecto, un usuario nuevo). */
  async function pendingReview(authorCookie?: string) {
    const cookie = authorCookie ?? (await signInAs(testApp, Role.USER));
    const game = await insertGame(testApp.prisma, options, { name: 'Celeste' });
    const userId = await userIdOf(testApp, cookie);
    const rating = await insertRating(testApp.prisma, { userId, gameId: game.id, score: 85 });
    const review = await insertReview(testApp.prisma, { ratingId: rating.id });
    return { authorCookie: cookie, game, review };
  }

  const approve = (id: string, cookie = adminCookie) =>
    request(testApp.server).post(approvePath(id)).set('Cookie', cookie);
  const reject = (id: string, body: object, cookie = adminCookie) =>
    request(testApp.server).post(rejectPath(id)).set('Cookie', cookie).send(body);
  const statusOf = async (id: string) =>
    (await testApp.prisma.review.findUniqueOrThrow({ where: { id } })).status;

  it('un usuario común no puede decidir: 403', async () => {
    const { authorCookie, review } = await pendingReview();

    await approve(review.id, authorCookie).expect(403);
    await reject(review.id, { reason: REASON }, authorCookie).expect(403);
  });

  it('aprobar la publica y guarda quién la decidió y cuándo', async () => {
    const { game, review } = await pendingReview();

    const response = await approve(review.id).expect(200);

    expect(response.body).toEqual({ status: 'APPROVED' });
    const saved = await testApp.prisma.review.findUniqueOrThrow({ where: { id: review.id } });
    expect(saved).toMatchObject({
      decidedAt: NOW,
      decidedById: await userIdOf(testApp, adminCookie),
    });
    const published = await request(testApp.server).get(reviewsPath(game.id)).expect(200);
    expect(published.body).toMatchObject({ total: 1 });
  });

  it('rechazar guarda el motivo, sin los espacios de los extremos, y el autor lo ve', async () => {
    const { authorCookie, game, review } = await pendingReview();

    const response = await reject(review.id, { reason: `  ${REASON}  ` }).expect(200);

    expect(response.body).toEqual({ status: 'REJECTED' });
    const mine = await request(testApp.server)
      .get(reviewPath(game.id))
      .set('Cookie', authorCookie)
      .expect(200);
    expect(mine.body).toMatchObject({ status: 'REJECTED', rejectionReason: REASON });
  });

  it.each([
    ['corto', { reason: 'no' }],
    ['de 501 caracteres', { reason: 'x'.repeat(501) }],
    ['ausente', {}],
  ])('un motivo %s responde 400 y la reseña sigue pendiente', async (_, body) => {
    const { review } = await pendingReview();

    await reject(review.id, body).expect(400);

    expect(await statusOf(review.id)).toBe(ReviewStatus.PENDING);
  });

  it('nadie decide sobre su propia reseña, pero otro admin sí', async () => {
    const { review } = await pendingReview(adminCookie);

    await approve(review.id).expect(403);
    await reject(review.id, { reason: REASON }).expect(403);
    expect(await statusOf(review.id)).toBe(ReviewStatus.PENDING);

    await approve(review.id, await signInAs(testApp, Role.ADMIN)).expect(200);
    expect(await statusOf(review.id)).toBe(ReviewStatus.APPROVED);
  });

  it('una reseña ya decidida responde 409 y no cambia', async () => {
    const { review } = await pendingReview();
    await approve(review.id).expect(200);

    await reject(review.id, { reason: REASON }).expect(409);

    expect(await statusOf(review.id)).toBe(ReviewStatus.APPROVED);
  });

  it.each([
    ['no existe', '6f1c3a52-8d2e-4b7a-9c1f-2e3d4a5b6c7d'],
    ['tiene un id que no es UUID', 'no-es-un-uuid'],
  ])('una reseña que %s responde 404', async (_, id) => {
    await approve(id).expect(404);
    await reject(id, { reason: REASON }).expect(404);
  });

  it('una reseña de un juego dado de baja responde 404', async () => {
    const { game, review } = await pendingReview();
    await testApp.prisma.game.update({ where: { id: game.id }, data: { deletedAt: NOW } });

    await approve(review.id).expect(404);

    expect(await statusOf(review.id)).toBe(ReviewStatus.PENDING);
  });
});
