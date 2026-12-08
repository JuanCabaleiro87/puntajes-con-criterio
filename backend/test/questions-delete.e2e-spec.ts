import request from 'supertest';
import { QuestionsService } from '../src/games/questions.service.js';
import { Role } from '../src/generated/prisma/client.js';
import { createTestApp, type TestApp } from './utils/app.js';
import { signInAs } from './utils/auth.js';
import {
  type CatalogOptions,
  createCatalogOptions,
  insertGame,
  validQuestion,
} from './utils/catalog.js';
import { resetDatabase } from './utils/database.js';

describe('Borrado de preguntas (e2e)', () => {
  let testApp: TestApp;
  let options: CatalogOptions;
  let adminCookie: string;

  beforeAll(async () => {
    testApp = await createTestApp();
  });

  afterAll(async () => {
    await testApp.app.close();
  });

  beforeEach(async () => {
    await resetDatabase(testApp.prisma);
    options = await createCatalogOptions(testApp.prisma);
    adminCookie = await signInAs(testApp, Role.ADMIN);
  });

  /** Un juego con `count` preguntas (el helper crea 3) y los ids de todas. */
  const gameWithQuestions = async (count: number) => {
    const game = await insertGame(testApp.prisma, options, { name: 'Doom' });
    for (let extra = 3; extra < count; extra++) {
      await testApp.prisma.question.create({ data: { gameId: game.id, ...validQuestion() } });
    }
    const questions = await testApp.prisma.question.findMany({ where: { gameId: game.id } });
    return { gameId: game.id, questionIds: questions.map(({ id }) => id) };
  };

  const removeQuestion = (gameId: string, questionId: string, cookie = adminCookie) =>
    request(testApp.server)
      .delete(`/api/admin/games/${gameId}/questions/${questionId}`)
      .set('Cookie', cookie);

  const questionCount = (gameId: string) => testApp.prisma.question.count({ where: { gameId } });

  it('con 4 preguntas borra una y quedan 3', async () => {
    const { gameId, questionIds } = await gameWithQuestions(4);

    await removeQuestion(gameId, questionIds[0]).expect(204);

    expect(await questionCount(gameId)).toBe(3);
  });

  it('con 3 preguntas responde 409 y no borra nada', async () => {
    const { gameId, questionIds } = await gameWithQuestions(3);

    const response = await removeQuestion(gameId, questionIds[0]).expect(409);

    expect(response.body).toMatchObject({
      message: 'Un juego necesita al menos 3 preguntas.',
    });
    expect(await questionCount(gameId)).toBe(3);
  });

  it('borrados simultáneos con 4 preguntas dejan 3', async () => {
    const { gameId, questionIds } = await gameWithQuestions(4);
    // Directo contra el servicio, y con el pool de conexiones ya abierto: si no, la primera
    // transacción termina antes de que las demás consigan conexión y nunca se superponen.
    await Promise.all(
      questionIds.map(() => testApp.prisma.$transaction((tx) => tx.$executeRaw`SELECT 1`)),
    );
    const questions = testApp.app.get(QuestionsService);

    const results = await Promise.allSettled(
      questionIds.map((questionId) => questions.remove(gameId, questionId)),
    );

    expect(results.filter(({ status }) => status === 'fulfilled')).toHaveLength(1);
    expect(await questionCount(gameId)).toBe(3);
  });

  it('responde 404 si la pregunta es de otro juego', async () => {
    const { gameId } = await gameWithQuestions(4);
    const other = await insertGame(testApp.prisma, options, { name: 'Quake' });
    const otherQuestion = await testApp.prisma.question.findFirstOrThrow({
      where: { gameId: other.id },
    });

    await removeQuestion(gameId, otherQuestion.id).expect(404);
    expect(await questionCount(other.id)).toBe(3);
  });

  it('un usuario común recibe 403', async () => {
    const { gameId, questionIds } = await gameWithQuestions(4);
    const userCookie = await signInAs(testApp, Role.USER);

    await removeQuestion(gameId, questionIds[0], userCookie).expect(403);
    expect(await questionCount(gameId)).toBe(4);
  });
});
