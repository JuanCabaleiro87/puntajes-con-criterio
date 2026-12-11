import request from 'supertest';
import { QuizStatus, Role } from '../src/generated/prisma/client.js';
import { createTestApp, type TestApp } from './utils/app.js';
import { signInAs } from './utils/auth.js';
import { type CatalogOptions, createCatalogOptions, insertGame } from './utils/catalog.js';
import { resetDatabase } from './utils/database.js';
import { insertQuizAttempt, passQuiz, ratingPath, userIdOf } from './utils/ratings.js';

const NOW = new Date('2026-12-10T15:00:00Z');
const TWO_DAYS_AGO = new Date('2026-12-08T15:00:00Z');

describe('Calificar un juego (e2e)', () => {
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

  /** Un usuario con el rol pedido, su cookie y un juego con el quiz ya aprobado. */
  async function readyToRate(role: Role = Role.USER) {
    const cookie = await signInAs(testApp, role);
    const game = await insertGame(testApp.prisma, options, { name: 'Doom' });
    await passQuiz(testApp.prisma, await userIdOf(testApp, cookie), game.id);
    return { cookie, game };
  }

  const ratingsOf = (gameId: string) => testApp.prisma.rating.count({ where: { gameId } });

  it('sin sesión responde 401', async () => {
    const game = await insertGame(testApp.prisma, options, { name: 'Doom' });

    await request(testApp.server).post(ratingPath(game.id)).send({ score: 80 }).expect(401);
  });

  it.each([Role.USER, Role.ADMIN])(
    'con el quiz aprobado (rol %s) registra la calificación con la fecha del reloj',
    async (role) => {
      const { cookie, game } = await readyToRate(role);

      const response = await request(testApp.server)
        .post(ratingPath(game.id))
        .set('Cookie', cookie)
        .send({ score: 85 })
        .expect(201);

      const expected = { status: 'PUBLISHED', score: 85, ratedAt: NOW.toISOString() };
      expect(response.body).toEqual(expected);
      const mine = await request(testApp.server)
        .get(ratingPath(game.id))
        .set('Cookie', cookie)
        .expect(200);
      expect(mine.body).toEqual(expected);
    },
  );

  it.each([1, 100])('acepta el puntaje límite %d', async (score) => {
    const { cookie, game } = await readyToRate();

    await request(testApp.server)
      .post(ratingPath(game.id))
      .set('Cookie', cookie)
      .send({ score })
      .expect(201);
  });

  it.each([
    ['0', { score: 0 }],
    ['101', { score: 101 }],
    ['50.5', { score: 50.5 }],
    ['un texto', { score: 'ochenta' }],
    ['sin puntaje', {}],
  ])('rechaza con 400 un puntaje inválido: %s', async (_, body) => {
    const { cookie, game } = await readyToRate();

    await request(testApp.server)
      .post(ratingPath(game.id))
      .set('Cookie', cookie)
      .send(body)
      .expect(400);

    expect(await ratingsOf(game.id)).toBe(0);
  });

  it('sin haber intentado el quiz responde 403', async () => {
    const cookie = await signInAs(testApp, Role.USER);
    const game = await insertGame(testApp.prisma, options, { name: 'Doom' });

    await request(testApp.server)
      .post(ratingPath(game.id))
      .set('Cookie', cookie)
      .send({ score: 80 })
      .expect(403);

    expect(await ratingsOf(game.id)).toBe(0);
  });

  it.each([
    ['en curso', QuizStatus.IN_PROGRESS],
    ['en cooldown', QuizStatus.FAILED],
  ])('con el quiz %s responde 403', async (_, status) => {
    const cookie = await signInAs(testApp, Role.USER);
    const game = await insertGame(testApp.prisma, options, { name: 'Doom' });
    await insertQuizAttempt(testApp.prisma, {
      userId: await userIdOf(testApp, cookie),
      gameId: game.id,
      status,
      finishedAt: TWO_DAYS_AGO,
    });

    await request(testApp.server)
      .post(ratingPath(game.id))
      .set('Cookie', cookie)
      .send({ score: 80 })
      .expect(403);

    expect(await ratingsOf(game.id)).toBe(0);
  });

  it('el quiz aprobado de otro juego no habilita a calificar este', async () => {
    const { cookie } = await readyToRate();
    const otherGame = await insertGame(testApp.prisma, options, { name: 'Quake' });

    await request(testApp.server)
      .post(ratingPath(otherGame.id))
      .set('Cookie', cookie)
      .send({ score: 80 })
      .expect(403);
  });

  it('un juego dado de baja responde 404 aunque el quiz esté aprobado', async () => {
    const { cookie, game } = await readyToRate();
    await testApp.prisma.game.update({ where: { id: game.id }, data: { deletedAt: NOW } });

    await request(testApp.server)
      .post(ratingPath(game.id))
      .set('Cookie', cookie)
      .send({ score: 80 })
      .expect(404);

    expect(await ratingsOf(game.id)).toBe(0);
  });

  it('un segundo intento responde 409 y deja intacta la primera calificación', async () => {
    const { cookie, game } = await readyToRate();
    await request(testApp.server)
      .post(ratingPath(game.id))
      .set('Cookie', cookie)
      .send({ score: 85 })
      .expect(201);

    await request(testApp.server)
      .post(ratingPath(game.id))
      .set('Cookie', cookie)
      .send({ score: 40 })
      .expect(409);

    const mine = await request(testApp.server)
      .get(ratingPath(game.id))
      .set('Cookie', cookie)
      .expect(200);
    expect(mine.body).toMatchObject({ status: 'PUBLISHED', score: 85 });
    expect(await ratingsOf(game.id)).toBe(1);
  });
});
