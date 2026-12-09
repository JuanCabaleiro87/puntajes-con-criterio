import request from 'supertest';
import { Role } from '../src/generated/prisma/client.js';
import { createTestApp, type TestApp } from './utils/app.js';
import { signInAs } from './utils/auth.js';
import { createCatalogOptions, insertGame, validQuestion } from './utils/catalog.js';
import { resetDatabase } from './utils/database.js';
import {
  answersPath,
  correctAnswerAt,
  FIVE_QUESTION_DRAW,
  FIVE_QUESTION_DRAW_PICKS,
  fillQuestionBank,
  questionBank,
  quizPath,
} from './utils/quiz.js';
import { ScriptedRandom } from './utils/random.js';

describe('Cambios en el banco de preguntas durante el quiz (e2e)', () => {
  let testApp: TestApp;
  const random = new ScriptedRandom();
  let gameId: string;
  let cookie: string;
  let adminCookie: string;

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
    adminCookie = await signInAs(testApp, Role.ADMIN);
    // Alcanza para dos sorteos: el que se descarta y el nuevo.
    random.script([...FIVE_QUESTION_DRAW, ...FIVE_QUESTION_DRAW]);
  });

  const getState = () =>
    request(testApp.server).get(quizPath(gameId)).set('Cookie', cookie).expect(200);
  const start = () =>
    request(testApp.server).post(quizPath(gameId)).set('Cookie', cookie).expect(200);
  const latestAttempt = () =>
    testApp.prisma.quizAttempt.findFirstOrThrow({
      where: { gameId },
      orderBy: { startedAt: 'desc' },
    });

  /** La pregunta del banco que salió sorteada en esa posición (1 a 3). */
  async function drawnQuestion(position: number) {
    const bank = await questionBank(testApp.prisma, gameId);
    return bank[FIVE_QUESTION_DRAW_PICKS[position - 1]];
  }

  async function answerCorrectly(position: number) {
    const attempt = await latestAttempt();
    const option = await correctAnswerAt(testApp.prisma, attempt.id, position);
    return request(testApp.server)
      .post(answersPath(gameId))
      .set('Cookie', cookie)
      .send({ position, option })
      .expect(200);
  }

  const deleteQuestion = (questionId: string) =>
    request(testApp.server)
      .delete(`/api/admin/games/${gameId}/questions/${questionId}`)
      .set('Cookie', adminCookie)
      .expect(204);
  const editQuestion = (questionId: string) =>
    request(testApp.server)
      .put(`/api/admin/games/${gameId}/questions/${questionId}`)
      .set('Cookie', adminCookie)
      .send(validQuestion())
      .expect(200);

  it('si borran una pregunta sorteada, el GET avisa sin escribir y empezar sortea de nuevo', async () => {
    // El segundo sorteo es sobre un banco de 4 preguntas.
    random.script([...FIVE_QUESTION_DRAW, 3, 0, 1, 3, 2, 1, 3, 2, 1, 3, 2, 1]);
    await start();
    await deleteQuestion((await drawnQuestion(3)).id);

    const state = await getState();
    const stillInProgress = await latestAttempt();
    const restarted = await start();

    expect(state.body).toEqual({ status: 'AVAILABLE', questionsChanged: true });
    expect(stillInProgress.status).toBe('IN_PROGRESS');
    expect(restarted.body).toMatchObject({ status: 'IN_PROGRESS', question: { position: 1 } });
    const statuses = await testApp.prisma.quizAttempt.findMany({
      orderBy: { startedAt: 'asc' },
      select: { status: true },
    });
    expect(statuses.map(({ status }) => status).sort((a, b) => a.localeCompare(b))).toEqual([
      'DISCARDED',
      'IN_PROGRESS',
    ]);
  });

  it('si editan una pregunta ya respondida, la siguiente respuesta no cuenta y no hay cooldown', async () => {
    await start();
    await answerCorrectly(1);
    await editQuestion((await drawnQuestion(1)).id);

    const response = await answerCorrectly(2);

    expect(response.body).toEqual({ status: 'AVAILABLE', questionsChanged: true });
    expect(await latestAttempt()).toMatchObject({ status: 'DISCARDED', currentPosition: 2 });
    expect((await getState()).body).toEqual({ status: 'AVAILABLE' });
  });

  it('una edición anterior al sorteo no afecta al quiz', async () => {
    const bank = await questionBank(testApp.prisma, gameId);
    for (const question of bank) await editQuestion(question.id);

    await start();
    for (const position of [1, 2]) await answerCorrectly(position);
    const result = await answerCorrectly(3);

    expect(result.body).toEqual({ status: 'PASSED' });
  });

  it('borrar o editar preguntas de un quiz ya aprobado no cambia el resultado', async () => {
    await start();
    for (const position of [1, 2, 3]) await answerCorrectly(position);

    await editQuestion((await drawnQuestion(1)).id);
    await deleteQuestion((await drawnQuestion(2)).id);

    expect((await getState()).body).toEqual({ status: 'PASSED' });
  });

  it('si dan de baja el juego con un quiz en curso, responder da 404', async () => {
    await start();
    const attempt = await latestAttempt();
    const option = await correctAnswerAt(testApp.prisma, attempt.id, 1);
    await request(testApp.server)
      .delete(`/api/admin/games/${gameId}`)
      .set('Cookie', adminCookie)
      .expect(204);

    await request(testApp.server)
      .post(answersPath(gameId))
      .set('Cookie', cookie)
      .send({ position: 1, option })
      .expect(404);
  });
});
