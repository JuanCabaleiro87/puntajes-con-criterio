import request from 'supertest';
import { RatingStatus, Role } from '../src/generated/prisma/client.js';
import { createTestApp, type TestApp } from './utils/app.js';
import { signInAs } from './utils/auth.js';
import { type CatalogOptions, createCatalogOptions, insertGame } from './utils/catalog.js';
import { resetDatabase } from './utils/database.js';
import {
  insertPublishedRatings,
  insertRating,
  passQuiz,
  ratingPath,
  userIdOf,
} from './utils/ratings.js';

const NOW = new Date('2026-12-10T15:00:00Z');
const JUSTIFICATION = 'Se cuelga cada dos por tres y perdí la partida entera.';
/** Cinco calificaciones publicadas con promedio 82. */
const FIVE_AROUND_82 = [80, 82, 84, 81, 83];

describe('Calificación atípica (e2e)', () => {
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

  /** Un juego con las calificaciones publicadas dadas y un usuario con el quiz aprobado. */
  async function gameWith(scores: number[]) {
    const game = await insertGame(testApp.prisma, options, { name: 'Celeste' });
    await insertPublishedRatings(testApp.prisma, game.id, scores);
    const cookie = await signInAs(testApp, Role.USER);
    const userId = await userIdOf(testApp, cookie);
    await passQuiz(testApp.prisma, userId, game.id);
    return { gameId: game.id, cookie, userId };
  }

  const rate = (gameId: string, cookie: string, body: object) =>
    request(testApp.server).post(ratingPath(gameId)).set('Cookie', cookie).send(body);

  const gameScore = (gameId: string) =>
    testApp.prisma.game.findUniqueOrThrow({
      where: { id: gameId },
      select: { averageScore: true, ratingCount: true },
    });

  it('con 4 calificaciones publicadas, un puntaje extremo se publica', async () => {
    const { gameId, cookie } = await gameWith([90, 90, 90, 90]);

    const response = await rate(gameId, cookie, { score: 10 }).expect(201);

    expect(response.body).toMatchObject({ status: 'PUBLISHED', score: 10 });
    expect(await gameScore(gameId)).toEqual({ averageScore: 74, ratingCount: 5 });
  });

  it('una atípica sin justificación responde 422 y no registra nada', async () => {
    const { gameId, cookie } = await gameWith(FIVE_AROUND_82);

    const response = await rate(gameId, cookie, { score: 15 }).expect(422);

    expect((response.body as { message: string }).message).toContain('82');
    expect(await testApp.prisma.rating.count({ where: { gameId } })).toBe(5);
  });

  it('con justificación queda en revisión y no cambia el promedio', async () => {
    const { gameId, cookie, userId } = await gameWith(FIVE_AROUND_82);

    const response = await rate(gameId, cookie, {
      score: 15,
      justification: `  ${JUSTIFICATION}  `,
    }).expect(201);

    expect(response.body).toEqual({ status: 'IN_REVIEW', score: 15, ratedAt: NOW.toISOString() });
    expect(await gameScore(gameId)).toEqual({ averageScore: 82, ratingCount: 5 });
    const saved = await testApp.prisma.rating.findFirstOrThrow({ where: { userId, gameId } });
    expect(saved).toMatchObject({ status: RatingStatus.IN_REVIEW, justification: JUSTIFICATION });
  });

  it('justo a 20 puntos del promedio se publica', async () => {
    const { gameId, cookie } = await gameWith(FIVE_AROUND_82);

    await rate(gameId, cookie, { score: 62 }).expect(201);

    expect(await gameScore(gameId)).toMatchObject({ ratingCount: 6 });
  });

  it('una que no es atípica se publica y no guarda la justificación', async () => {
    const { gameId, cookie, userId } = await gameWith(FIVE_AROUND_82);

    await rate(gameId, cookie, { score: 80, justification: JUSTIFICATION }).expect(201);

    const saved = await testApp.prisma.rating.findFirstOrThrow({ where: { userId, gameId } });
    expect(saved).toMatchObject({ status: RatingStatus.PUBLISHED, justification: null });
  });

  it.each([
    ['de 10 caracteres', 'x'.repeat(10)],
    ['de 500 caracteres', 'x'.repeat(500)],
  ])('acepta una justificación %s', async (_, justification) => {
    const { gameId, cookie } = await gameWith(FIVE_AROUND_82);

    await rate(gameId, cookie, { score: 15, justification }).expect(201);
  });

  it.each([
    ['corta, contada sin los espacios de los extremos', ' malo '],
    ['de 501 caracteres', 'x'.repeat(501)],
    ['que no es texto', 42],
  ])('una justificación %s responde 400', async (_, justification) => {
    const { gameId, cookie } = await gameWith(FIVE_AROUND_82);

    await rate(gameId, cookie, { score: 15, justification }).expect(400);

    expect(await testApp.prisma.rating.count({ where: { gameId } })).toBe(5);
  });

  it('con una calificación en revisión, calificar de nuevo responde 409', async () => {
    const { gameId, cookie } = await gameWith(FIVE_AROUND_82);
    await rate(gameId, cookie, { score: 15, justification: JUSTIFICATION }).expect(201);

    await rate(gameId, cookie, { score: 80 }).expect(409);
  });

  it('después de un rechazo se puede calificar de nuevo, y la rechazada queda guardada', async () => {
    const { gameId, cookie, userId } = await gameWith(FIVE_AROUND_82);
    await insertRating(testApp.prisma, {
      userId,
      gameId,
      score: 15,
      status: RatingStatus.REJECTED,
      justification: JUSTIFICATION,
      rejectionReason: 'Eso habla de tu PC, no del juego.',
    });

    const response = await rate(gameId, cookie, { score: 80 }).expect(201);

    expect(response.body).toMatchObject({ status: 'PUBLISHED', score: 80 });
    const statuses = await testApp.prisma.rating.findMany({
      where: { userId, gameId },
      select: { status: true },
      orderBy: { createdAt: 'asc' },
    });
    expect(statuses.map(({ status }) => status)).toEqual([
      RatingStatus.REJECTED,
      RatingStatus.PUBLISHED,
    ]);
  });

  it('después de un rechazo, otro puntaje atípico vuelve a revisión', async () => {
    const { gameId, cookie, userId } = await gameWith(FIVE_AROUND_82);
    await insertRating(testApp.prisma, {
      userId,
      gameId,
      score: 15,
      status: RatingStatus.REJECTED,
      rejectionReason: 'Eso habla de tu PC, no del juego.',
    });

    const response = await rate(gameId, cookie, {
      score: 20,
      justification: JUSTIFICATION,
    }).expect(201);

    expect(response.body).toMatchObject({ status: 'IN_REVIEW', score: 20 });
  });
});
