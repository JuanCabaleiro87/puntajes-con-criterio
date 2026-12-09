import { ConflictException } from '@nestjs/common';
import { Role } from '../src/generated/prisma/client.js';
import { QuizService } from '../src/quiz/quiz.service.js';
import { createTestApp, type TestApp } from './utils/app.js';
import { signInAs } from './utils/auth.js';
import { createCatalogOptions, insertGame } from './utils/catalog.js';
import { resetDatabase } from './utils/database.js';
import { correctAnswerAt, FIVE_QUESTION_DRAW, fillQuestionBank } from './utils/quiz.js';
import { ScriptedRandom } from './utils/random.js';

describe('Quiz con pedidos simultáneos (e2e)', () => {
  let testApp: TestApp;
  const random = new ScriptedRandom();
  let quiz: QuizService;
  let gameId: string;
  let userId: string;

  beforeAll(async () => {
    testApp = await createTestApp({ random });
    quiz = testApp.app.get(QuizService);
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
    await signInAs(testApp, Role.USER);
    userId = (await testApp.prisma.user.findFirstOrThrow()).id;
    random.script([...FIVE_QUESTION_DRAW, ...FIVE_QUESTION_DRAW]);
    // Directo contra el servicio, y con el pool de conexiones ya abierto: si no, el primer
    // pedido termina antes de que el otro consiga conexión y nunca se superponen.
    await Promise.all(
      [1, 2].map(() => testApp.prisma.$transaction((tx) => tx.$executeRaw`SELECT 1`)),
    );
  });

  it('dos inicios simultáneos dejan un solo quiz en curso y devuelven la misma pregunta', async () => {
    const results = await Promise.allSettled([
      quiz.start(userId, gameId),
      quiz.start(userId, gameId),
    ]);

    expect(results.map(({ status }) => status)).toEqual(['fulfilled', 'fulfilled']);
    const [first, second] = results.map((result) =>
      result.status === 'fulfilled' ? result.value : undefined,
    );
    expect(second).toEqual(first);
    expect(await testApp.prisma.quizAttempt.count({ where: { status: 'IN_PROGRESS' } })).toBe(1);
  });

  it('dos respuestas simultáneas a la misma pregunta: una avanza y la otra recibe 409', async () => {
    await quiz.start(userId, gameId);
    const attempt = await testApp.prisma.quizAttempt.findFirstOrThrow();
    const option = await correctAnswerAt(testApp.prisma, attempt.id, 1);

    const results = await Promise.allSettled([
      quiz.answer(userId, gameId, { position: 1, option }),
      quiz.answer(userId, gameId, { position: 1, option }),
    ]);

    expect(results.filter(({ status }) => status === 'fulfilled')).toHaveLength(1);
    const rejected = results.find((result) => result.status === 'rejected');
    expect(rejected?.reason).toBeInstanceOf(ConflictException);
    expect(await testApp.prisma.quizAttempt.findFirstOrThrow()).toMatchObject({
      currentPosition: 2,
    });
  });
});
