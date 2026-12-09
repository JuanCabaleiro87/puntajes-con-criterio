import request from 'supertest';
import { AdjustableClock } from '../src/clock/clock.js';
import { Role } from '../src/generated/prisma/client.js';
import { createTestApp, type TestApp } from './utils/app.js';
import { signInAs } from './utils/auth.js';
import { type CatalogOptions, createCatalogOptions, insertGame } from './utils/catalog.js';
import { resetDatabase } from './utils/database.js';
import {
  answersPath,
  FIVE_QUESTION_DRAW,
  fillQuestionBank,
  quizPath,
  wrongAnswerAt,
} from './utils/quiz.js';
import { ScriptedRandom } from './utils/random.js';

const FAILED_AT = new Date('2026-06-01T22:30:00.000Z');
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const RETRY_AT = new Date(FAILED_AT.getTime() + 7 * DAY);

describe('Fallar el quiz y el cooldown de 7 días (e2e)', () => {
  let testApp: TestApp;
  const random = new ScriptedRandom();
  const clock = new AdjustableClock(FAILED_AT);
  let options: CatalogOptions;
  let gameId: string;
  let cookie: string;

  beforeAll(async () => {
    testApp = await createTestApp({ random, clock });
  });

  afterAll(async () => {
    await testApp.app.close();
  });

  beforeEach(async () => {
    await resetDatabase(testApp.prisma);
    options = await createCatalogOptions(testApp.prisma);
    const game = await insertGame(testApp.prisma, options, { name: 'Chrono Trigger' });
    await fillQuestionBank(testApp.prisma, game.id, 5);
    gameId = game.id;
    cookie = await signInAs(testApp, Role.USER);
    clock.set(FAILED_AT);
    // Alcanza para dos sorteos: el que se falla y el del reintento.
    random.script([...FIVE_QUESTION_DRAW, ...FIVE_QUESTION_DRAW]);
  });

  const getState = (sessionCookie = cookie, id = gameId) =>
    request(testApp.server).get(quizPath(id)).set('Cookie', sessionCookie).expect(200);
  const start = () =>
    request(testApp.server).post(quizPath(gameId)).set('Cookie', cookie).expect(200);

  async function failQuiz() {
    await start();
    const attempt = await testApp.prisma.quizAttempt.findFirstOrThrow({ where: { gameId } });
    const option = await wrongAnswerAt(testApp.prisma, attempt.id, 1);
    return request(testApp.server)
      .post(answersPath(gameId))
      .set('Cookie', cookie)
      .send({ position: 1, option })
      .expect(200);
  }

  it('una respuesta incorrecta da el quiz por fallado, sin revelar la correcta', async () => {
    const response = await failQuiz();

    // toEqual exacto: ni la opción correcta ni las preguntas que faltaban.
    expect(response.body).toEqual({ status: 'COOLDOWN', retryAt: RETRY_AT.toISOString() });
    expect(await testApp.prisma.quizAttempt.findFirstOrThrow()).toMatchObject({
      status: 'FAILED',
      finishedAt: FAILED_AT,
    });
  });

  it('6 días y 23 horas después sigue en cooldown y no se puede empezar', async () => {
    await failQuiz();
    clock.set(new Date(FAILED_AT.getTime() + 6 * DAY + 23 * HOUR));

    const state = await getState();
    const started = await start();

    const cooldown = { status: 'COOLDOWN', retryAt: RETRY_AT.toISOString() };
    expect(state.body).toEqual(cooldown);
    expect(started.body).toEqual(cooldown);
    expect(await testApp.prisma.quizAttempt.count()).toBe(1);
  });

  it('a los 7 días exactos está disponible y empezar hace un sorteo nuevo', async () => {
    await failQuiz();
    clock.set(RETRY_AT);

    const state = await getState();
    const started = await start();

    expect(state.body).toEqual({ status: 'AVAILABLE' });
    expect(started.body).toMatchObject({ status: 'IN_PROGRESS', question: { position: 1 } });
    expect(await testApp.prisma.quizAttempt.count()).toBe(2);
  });

  it('el cooldown no afecta a otro juego ni a otro usuario', async () => {
    await failQuiz();
    const otherGame = await insertGame(testApp.prisma, options, { name: 'Doom' });
    const otherCookie = await signInAs(testApp, Role.USER);

    const otherGameState = await getState(cookie, otherGame.id);
    const otherUserState = await getState(otherCookie, gameId);

    expect(otherGameState.body).toEqual({ status: 'AVAILABLE' });
    expect(otherUserState.body).toEqual({ status: 'AVAILABLE' });
  });
});
