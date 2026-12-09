import request from 'supertest';
import { Role } from '../src/generated/prisma/client.js';
import { createTestApp, type TestApp } from './utils/app.js';
import { signInAs } from './utils/auth.js';
import { createCatalogOptions, insertGame } from './utils/catalog.js';
import { resetDatabase } from './utils/database.js';
import {
  answersPath,
  correctAnswerAt,
  FIVE_QUESTION_DRAW,
  FIVE_QUESTION_DRAW_ORDERS,
  FIVE_QUESTION_DRAW_PICKS,
  fillQuestionBank,
  questionBank,
  quizPath,
} from './utils/quiz.js';
import { ScriptedRandom } from './utils/random.js';

describe('Responder el quiz (e2e)', () => {
  let testApp: TestApp;
  const random = new ScriptedRandom();
  let gameId: string;
  let cookie: string;

  beforeAll(async () => {
    testApp = await createTestApp({ random });
  });

  afterAll(async () => {
    await testApp.app.close();
  });

  beforeEach(async () => {
    await resetDatabase(testApp.prisma);
    const options = await createCatalogOptions(testApp.prisma);
    const game = await insertGame(testApp.prisma, options, { name: 'Chrono Trigger' });
    await fillQuestionBank(testApp.prisma, game.id, 5);
    gameId = game.id;
    cookie = await signInAs(testApp, Role.USER);
    random.script(FIVE_QUESTION_DRAW);
  });

  const start = () =>
    request(testApp.server).post(quizPath(gameId)).set('Cookie', cookie).expect(200);
  const answer = (body: object) =>
    request(testApp.server).post(answersPath(gameId)).set('Cookie', cookie).send(body);
  const currentAttempt = () =>
    testApp.prisma.quizAttempt.findFirstOrThrow({
      where: { gameId },
      orderBy: { startedAt: 'desc' },
    });

  async function answerCorrectly(position: number) {
    const attempt = await currentAttempt();
    const option = await correctAnswerAt(testApp.prisma, attempt.id, position);
    return answer({ position, option });
  }

  it('las 3 correctas recorren las preguntas 2 y 3 y aprueban el quiz', async () => {
    await start();
    const bank = await questionBank(testApp.prisma, gameId);
    const expectedQuestion = (index: number) => {
      const question = bank[FIVE_QUESTION_DRAW_PICKS[index]];
      return {
        position: index + 1,
        total: 3,
        text: question.text,
        options: FIVE_QUESTION_DRAW_ORDERS[index].map((option) => question.options[option]),
      };
    };

    const second = await answerCorrectly(1).then((response) => response.body as unknown);
    const third = await answerCorrectly(2).then((response) => response.body as unknown);
    const result = await answerCorrectly(3).then((response) => response.body as unknown);

    expect(second).toEqual({ status: 'IN_PROGRESS', question: expectedQuestion(1) });
    expect(third).toEqual({ status: 'IN_PROGRESS', question: expectedQuestion(2) });
    expect(result).toEqual({ status: 'PASSED' });
    expect(await currentAttempt()).toMatchObject({ status: 'PASSED', currentPosition: 3 });
  });

  it('después de aprobar, empezar de nuevo informa PASSED sin crear otro intento', async () => {
    await start();
    for (const position of [1, 2, 3]) expect((await answerCorrectly(position)).status).toBe(200);

    const response = await start();

    expect(response.body).toEqual({ status: 'PASSED' });
    expect(await testApp.prisma.quizAttempt.count()).toBe(1);
  });

  it.each([
    { position: 1, option: 4 },
    { position: 1, option: -1 },
    { position: 1, option: 1.5 },
    { position: 0, option: 1 },
    { position: 4, option: 1 },
    { position: 1 },
    { option: 1 },
  ])('rechaza con 400 una respuesta inválida: %o', async (body) => {
    await start();

    await answer(body).expect(400);
  });

  it('sin un quiz en curso responde 409', async () => {
    await answer({ position: 1, option: 0 }).expect(409);
  });

  it('un doble envío de la misma posición responde 409 y no cuenta para la siguiente', async () => {
    await start();
    const attempt = await currentAttempt();
    const option = await correctAnswerAt(testApp.prisma, attempt.id, 1);
    await answer({ position: 1, option }).expect(200);

    await answer({ position: 1, option }).expect(409);

    expect(await currentAttempt()).toMatchObject({ status: 'IN_PROGRESS', currentPosition: 2 });
  });
});
