import request from 'supertest';
import { Role } from '../src/generated/prisma/client.js';
import { createTestApp, type TestApp } from './utils/app.js';
import { signInAs } from './utils/auth.js';
import { type CatalogOptions, createCatalogOptions, insertGame } from './utils/catalog.js';
import { resetDatabase } from './utils/database.js';
import {
  FIVE_QUESTION_DRAW,
  FIVE_QUESTION_DRAW_ORDERS,
  FIVE_QUESTION_DRAW_PICKS,
  fillQuestionBank,
  questionBank,
  quizPath,
} from './utils/quiz.js';
import { ScriptedRandom } from './utils/random.js';

describe('Empezar y retomar el quiz (e2e)', () => {
  let testApp: TestApp;
  let options: CatalogOptions;
  const random = new ScriptedRandom();

  beforeAll(async () => {
    testApp = await createTestApp({ random });
  });

  afterAll(async () => {
    await testApp.app.close();
  });

  beforeEach(async () => {
    await resetDatabase(testApp.prisma);
    options = await createCatalogOptions(testApp.prisma);
    random.script(FIVE_QUESTION_DRAW);
  });

  async function gameWithFiveQuestions() {
    const game = await insertGame(testApp.prisma, options, { name: 'Chrono Trigger' });
    await fillQuestionBank(testApp.prisma, game.id, 5);
    return game;
  }

  /** La pregunta 1 que debería mostrar el sorteo fijo, con sus opciones en el orden mezclado. */
  async function expectedFirstQuestion(gameId: string) {
    const bank = await questionBank(testApp.prisma, gameId);
    const first = bank[FIVE_QUESTION_DRAW_PICKS[0]];
    return {
      position: 1,
      total: 3,
      text: first.text,
      options: FIVE_QUESTION_DRAW_ORDERS[0].map((index) => first.options[index]),
    };
  }

  it('sin sesión responde 401', async () => {
    const game = await gameWithFiveQuestions();

    await request(testApp.server).post(quizPath(game.id)).expect(401);
  });

  it('un juego inexistente o dado de baja responde 404', async () => {
    const cookie = await signInAs(testApp, Role.USER);
    const deleted = await insertGame(testApp.prisma, options, {
      name: 'Doom',
      deletedAt: new Date(),
    });

    await request(testApp.server)
      .post(quizPath('6f1c3a52-8d2e-4b7a-9c1f-2e3d4a5b6c7d'))
      .set('Cookie', cookie)
      .expect(404);
    await request(testApp.server).post(quizPath(deleted.id)).set('Cookie', cookie).expect(404);
  });

  it.each([Role.USER, Role.ADMIN])(
    'empezar (rol %s) devuelve la pregunta 1 sorteada con las opciones mezcladas',
    async (role) => {
      const cookie = await signInAs(testApp, role);
      const game = await gameWithFiveQuestions();

      const response = await request(testApp.server)
        .post(quizPath(game.id))
        .set('Cookie', cookie)
        .expect(200);

      // toEqual exacto: ni la opción correcta ni datos de las otras preguntas sorteadas.
      expect(response.body).toEqual({
        status: 'IN_PROGRESS',
        question: await expectedFirstQuestion(game.id),
      });
    },
  );

  it('guarda el sorteo: las 3 preguntas elegidas, sus versiones y el orden de las opciones', async () => {
    const cookie = await signInAs(testApp, Role.USER);
    const game = await gameWithFiveQuestions();
    const bank = await questionBank(testApp.prisma, game.id);

    await request(testApp.server).post(quizPath(game.id)).set('Cookie', cookie).expect(200);

    const attempt = await testApp.prisma.quizAttempt.findFirstOrThrow({
      where: { gameId: game.id },
      include: { questions: { orderBy: { position: 'asc' } } },
    });
    expect(attempt).toMatchObject({ status: 'IN_PROGRESS', currentPosition: 1 });
    expect(attempt.questions).toEqual(
      FIVE_QUESTION_DRAW_PICKS.map((pick, index) => ({
        attemptId: attempt.id,
        position: index + 1,
        questionId: bank[pick].id,
        questionVersion: bank[pick].version,
        optionOrder: FIVE_QUESTION_DRAW_ORDERS[index],
      })),
    );
  });

  it('retomar devuelve la misma pregunta con el mismo orden, sin otro sorteo', async () => {
    const cookie = await signInAs(testApp, Role.USER);
    const game = await gameWithFiveQuestions();
    const first = await request(testApp.server)
      .post(quizPath(game.id))
      .set('Cookie', cookie)
      .expect(200);

    // Si hiciera otro sorteo, el azar ya consumido lo haría fallar.
    const again = await request(testApp.server)
      .post(quizPath(game.id))
      .set('Cookie', cookie)
      .expect(200);
    const state = await request(testApp.server)
      .get(quizPath(game.id))
      .set('Cookie', cookie)
      .expect(200);

    expect(again.body).toEqual(first.body);
    expect(state.body).toEqual(first.body);
    expect(await testApp.prisma.quizAttempt.count()).toBe(1);
  });
});
