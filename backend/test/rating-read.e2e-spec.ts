import request from 'supertest';
import { RatingStatus, Role } from '../src/generated/prisma/client.js';
import { createTestApp, type TestApp } from './utils/app.js';
import { signInAs } from './utils/auth.js';
import { type CatalogOptions, createCatalogOptions, insertGame } from './utils/catalog.js';
import { resetDatabase } from './utils/database.js';
import { insertRating, ratingPath, userIdOf } from './utils/ratings.js';

describe('Calificación propia (e2e)', () => {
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

  it('sin sesión responde 401', async () => {
    const game = await insertGame(testApp.prisma, options, { name: 'Doom' });

    await request(testApp.server).get(ratingPath(game.id)).expect(401);
  });

  it('quien no calificó el juego recibe el estado NONE', async () => {
    const cookie = await signInAs(testApp, Role.USER);
    const game = await insertGame(testApp.prisma, options, { name: 'Doom' });

    const response = await request(testApp.server)
      .get(ratingPath(game.id))
      .set('Cookie', cookie)
      .expect(200);

    expect(response.body).toEqual({ status: 'NONE' });
  });

  it('quien calificó el juego recibe su calificación publicada, con el puntaje y la fecha', async () => {
    const cookie = await signInAs(testApp, Role.USER);
    const game = await insertGame(testApp.prisma, options, { name: 'Doom' });
    const userId = await userIdOf(testApp, cookie);
    await insertRating(testApp.prisma, {
      userId,
      gameId: game.id,
      score: 85,
      createdAt: new Date('2026-12-05T10:30:00Z'),
    });

    const response = await request(testApp.server)
      .get(ratingPath(game.id))
      .set('Cookie', cookie)
      .expect(200);

    expect(response.body).toEqual({
      status: 'PUBLISHED',
      score: 85,
      ratedAt: '2026-12-05T10:30:00.000Z',
    });
  });

  it('una calificación atípica en revisión responde IN_REVIEW, sin la justificación', async () => {
    const cookie = await signInAs(testApp, Role.USER);
    const game = await insertGame(testApp.prisma, options, { name: 'Doom' });
    await insertRating(testApp.prisma, {
      userId: await userIdOf(testApp, cookie),
      gameId: game.id,
      score: 15,
      status: RatingStatus.IN_REVIEW,
      justification: 'Se me colgó tres veces en el mismo nivel.',
      createdAt: new Date('2026-12-05T10:30:00Z'),
    });

    const response = await request(testApp.server)
      .get(ratingPath(game.id))
      .set('Cookie', cookie)
      .expect(200);

    expect(response.body).toEqual({
      status: 'IN_REVIEW',
      score: 15,
      ratedAt: '2026-12-05T10:30:00.000Z',
    });
  });

  it('una calificación rechazada responde REJECTED con el motivo', async () => {
    const cookie = await signInAs(testApp, Role.USER);
    const game = await insertGame(testApp.prisma, options, { name: 'Doom' });
    await insertRating(testApp.prisma, {
      userId: await userIdOf(testApp, cookie),
      gameId: game.id,
      score: 15,
      status: RatingStatus.REJECTED,
      justification: 'Se me colgó tres veces en el mismo nivel.',
      rejectionReason: 'Eso habla de tu PC, no del juego.',
      createdAt: new Date('2026-12-05T10:30:00Z'),
    });

    const response = await request(testApp.server)
      .get(ratingPath(game.id))
      .set('Cookie', cookie)
      .expect(200);

    expect(response.body).toEqual({
      status: 'REJECTED',
      score: 15,
      ratedAt: '2026-12-05T10:30:00.000Z',
      rejectionReason: 'Eso habla de tu PC, no del juego.',
    });
  });

  it('con una rechazada y una publicada después, responde la publicada', async () => {
    const cookie = await signInAs(testApp, Role.USER);
    const game = await insertGame(testApp.prisma, options, { name: 'Doom' });
    const userId = await userIdOf(testApp, cookie);
    await insertRating(testApp.prisma, {
      userId,
      gameId: game.id,
      score: 15,
      status: RatingStatus.REJECTED,
      rejectionReason: 'Eso habla de tu PC, no del juego.',
      createdAt: new Date('2026-12-05T10:30:00Z'),
    });
    await insertRating(testApp.prisma, {
      userId,
      gameId: game.id,
      score: 80,
      createdAt: new Date('2026-12-06T10:30:00Z'),
    });

    const response = await request(testApp.server)
      .get(ratingPath(game.id))
      .set('Cookie', cookie)
      .expect(200);

    expect(response.body).toEqual({
      status: 'PUBLISHED',
      score: 80,
      ratedAt: '2026-12-06T10:30:00.000Z',
    });
  });

  it('no muestra la calificación de otro usuario', async () => {
    const cookie = await signInAs(testApp, Role.USER);
    const otherCookie = await signInAs(testApp, Role.USER);
    const game = await insertGame(testApp.prisma, options, { name: 'Doom' });
    await insertRating(testApp.prisma, {
      userId: await userIdOf(testApp, otherCookie),
      gameId: game.id,
      score: 40,
    });

    const response = await request(testApp.server)
      .get(ratingPath(game.id))
      .set('Cookie', cookie)
      .expect(200);

    expect(response.body).toEqual({ status: 'NONE' });
  });

  it.each([
    ['no existe', '6f1c3a52-8d2e-4b7a-9c1f-2e3d4a5b6c7d'],
    ['tiene un id que no es UUID', 'no-es-un-uuid'],
  ])('un juego que %s responde 404', async (_, gameId) => {
    const cookie = await signInAs(testApp, Role.USER);

    await request(testApp.server).get(ratingPath(gameId)).set('Cookie', cookie).expect(404);
  });

  it('un juego dado de baja responde 404', async () => {
    const cookie = await signInAs(testApp, Role.USER);
    const game = await insertGame(testApp.prisma, options, { name: 'Doom', deletedAt: new Date() });

    await request(testApp.server).get(ratingPath(game.id)).set('Cookie', cookie).expect(404);
  });
});
