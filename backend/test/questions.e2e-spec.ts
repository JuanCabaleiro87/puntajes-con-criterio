import request from 'supertest';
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

interface QuestionBody {
  id: string;
  text: string;
  options: string[];
  correctOption: number;
}

describe('Banco de preguntas de un juego (e2e)', () => {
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

  const questionsPath = (gameId: string) => `/api/admin/games/${gameId}/questions`;
  const firstQuestionOf = async (gameId: string) =>
    testApp.prisma.question.findFirstOrThrow({ where: { gameId }, orderBy: { createdAt: 'asc' } });

  describe('ver', () => {
    it('un administrador recibe las preguntas con sus opciones y la correcta', async () => {
      const game = await insertGame(testApp.prisma, options, { name: 'Doom' });
      const saved = await testApp.prisma.question.findMany({ where: { gameId: game.id } });

      const response = await request(testApp.server)
        .get(questionsPath(game.id))
        .set('Cookie', adminCookie)
        .expect(200);

      const body = response.body as QuestionBody[];
      expect(body).toHaveLength(3);
      expect(body).toEqual(
        expect.arrayContaining(
          saved.map(({ id, text, options: questionOptions, correctOption }) => ({
            id,
            text,
            options: questionOptions,
            correctOption,
          })),
        ),
      );
    });

    it('un usuario común recibe 403', async () => {
      const game = await insertGame(testApp.prisma, options, { name: 'Doom' });
      const userCookie = await signInAs(testApp, Role.USER);

      await request(testApp.server)
        .get(questionsPath(game.id))
        .set('Cookie', userCookie)
        .expect(403);
    });

    it('un juego dado de baja responde 404', async () => {
      const game = await insertGame(testApp.prisma, options, {
        name: 'Doom',
        deletedAt: new Date(),
      });

      await request(testApp.server)
        .get(questionsPath(game.id))
        .set('Cookie', adminCookie)
        .expect(404);
    });
  });

  describe('agregar', () => {
    it('agrega una pregunta válida', async () => {
      const game = await insertGame(testApp.prisma, options, { name: 'Doom' });
      const question = validQuestion();

      const response = await request(testApp.server)
        .post(questionsPath(game.id))
        .set('Cookie', adminCookie)
        .send(question)
        .expect(201);

      expect(response.body).toEqual({ id: expect.any(String) as string, ...question });
      expect(await testApp.prisma.question.count({ where: { gameId: game.id } })).toBe(4);
    });

    it.each<[string, object]>([
      ['con 3 opciones', { ...validQuestion(), options: ['Uno', 'Dos', 'Tres'] }],
      ['con opciones repetidas', { ...validQuestion(), options: ['Uno', 'uno', 'Dos', 'Tres'] }],
      ['con la correcta fuera de rango', { ...validQuestion(), correctOption: -1 }],
    ])('rechaza con 400 una pregunta %s', async (_case, question) => {
      const game = await insertGame(testApp.prisma, options, { name: 'Doom' });

      await request(testApp.server)
        .post(questionsPath(game.id))
        .set('Cookie', adminCookie)
        .send(question)
        .expect(400);

      expect(await testApp.prisma.question.count({ where: { gameId: game.id } })).toBe(3);
    });

    it('un juego dado de baja responde 404', async () => {
      const game = await insertGame(testApp.prisma, options, {
        name: 'Doom',
        deletedAt: new Date(),
      });

      await request(testApp.server)
        .post(questionsPath(game.id))
        .set('Cookie', adminCookie)
        .send(validQuestion())
        .expect(404);
    });
  });

  describe('editar', () => {
    it('cambia el texto, las opciones y la correcta', async () => {
      const game = await insertGame(testApp.prisma, options, { name: 'Doom' });
      const question = await firstQuestionOf(game.id);
      const changes = {
        text: '¿Cuál es el arma más famosa de Doom?',
        options: ['BFG 9000', 'Espada láser', 'Arco', 'Boomerang'],
        correctOption: 0,
      };

      const response = await request(testApp.server)
        .put(`${questionsPath(game.id)}/${question.id}`)
        .set('Cookie', adminCookie)
        .send(changes)
        .expect(200);

      expect(response.body).toEqual({ id: question.id, ...changes });
      const saved = await testApp.prisma.question.findUniqueOrThrow({ where: { id: question.id } });
      expect(saved).toMatchObject(changes);
    });

    it('cada edición sube la versión de la pregunta', async () => {
      const game = await insertGame(testApp.prisma, options, { name: 'Doom' });
      const question = await firstQuestionOf(game.id);
      const edit = () =>
        request(testApp.server)
          .put(`${questionsPath(game.id)}/${question.id}`)
          .set('Cookie', adminCookie)
          .send(validQuestion())
          .expect(200);

      await edit();
      await edit();

      const saved = await testApp.prisma.question.findUniqueOrThrow({ where: { id: question.id } });
      expect(saved.version).toBe(question.version + 2);
    });

    it('rechaza con 400 una edición inválida', async () => {
      const game = await insertGame(testApp.prisma, options, { name: 'Doom' });
      const question = await firstQuestionOf(game.id);

      await request(testApp.server)
        .put(`${questionsPath(game.id)}/${question.id}`)
        .set('Cookie', adminCookie)
        .send({ ...validQuestion(), options: ['Uno', 'Dos', 'Tres'] })
        .expect(400);
    });

    it('responde 404 si la pregunta es de otro juego', async () => {
      const game = await insertGame(testApp.prisma, options, { name: 'Doom' });
      const other = await insertGame(testApp.prisma, options, { name: 'Quake' });
      const otherQuestion = await firstQuestionOf(other.id);

      await request(testApp.server)
        .put(`${questionsPath(game.id)}/${otherQuestion.id}`)
        .set('Cookie', adminCookie)
        .send(validQuestion())
        .expect(404);
    });

    it('responde 404 si el juego fue dado de baja', async () => {
      const game = await insertGame(testApp.prisma, options, {
        name: 'Doom',
        deletedAt: new Date(),
      });
      const question = await firstQuestionOf(game.id);

      await request(testApp.server)
        .put(`${questionsPath(game.id)}/${question.id}`)
        .set('Cookie', adminCookie)
        .send(validQuestion())
        .expect(404);
    });
  });
});
