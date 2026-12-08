import request from 'supertest';
import { Role } from '../src/generated/prisma/client.js';
import { createTestApp, type TestApp } from './utils/app.js';
import { signInAs } from './utils/auth.js';
import {
  type CatalogOptions,
  createCatalogOptions,
  validGamePayload,
  validQuestion,
} from './utils/catalog.js';
import { resetDatabase } from './utils/database.js';

/** El reloj de la app queda fijo en este día: el año actual es 2026. */
const NOW = new Date('2026-06-15T12:00:00Z');
const UNKNOWN_ID = 9999;

type Payload = ReturnType<typeof validGamePayload>;

describe('Validación del alta de juegos (e2e)', () => {
  let testApp: TestApp;
  let options: CatalogOptions;
  let adminCookie: string;

  beforeAll(async () => {
    testApp = await createTestApp({ now: NOW });
  });

  afterAll(async () => {
    await testApp.app.close();
  });

  beforeEach(async () => {
    await resetDatabase(testApp.prisma);
    options = await createCatalogOptions(testApp.prisma);
    adminCookie = await signInAs(testApp, Role.ADMIN);
  });

  const expectRejected = async (payload: object) => {
    await request(testApp.server)
      .post('/api/admin/games')
      .set('Cookie', adminCookie)
      .send(payload)
      .expect(400);
    expect(await testApp.prisma.game.count()).toBe(0);
    expect(await testApp.prisma.question.count()).toBe(0);
  };

  const withQuestion = (payload: Payload, question: object): Payload => ({
    ...payload,
    questions: [validQuestion(), validQuestion(), question as Payload['questions'][number]],
  });

  it.each<[string, (payload: Payload) => object]>([
    ['nombre vacío', (payload) => ({ ...payload, name: '   ' })],
    ['nombre de más de 100 caracteres', (payload) => ({ ...payload, name: 'a'.repeat(101) })],
    ['año no entero', (payload) => ({ ...payload, year: 1998.5 })],
    ['año anterior a 1970', (payload) => ({ ...payload, year: 1969 })],
    ['año posterior al actual', (payload) => ({ ...payload, year: 2027 })],
    ['descripción de 301 caracteres', (payload) => ({ ...payload, description: 'a'.repeat(301) })],
    [
      'imagen con esquema javascript',
      (payload) => ({ ...payload, imageUrl: 'javascript:alert(1)' }),
    ],
    ['sin géneros', (payload) => ({ ...payload, genreIds: [] })],
    ['sin plataformas', (payload) => ({ ...payload, platformIds: [] })],
    [
      'géneros repetidos',
      (payload) => ({ ...payload, genreIds: [payload.genreIds[0], payload.genreIds[0]] }),
    ],
    ['un género inexistente', (payload) => ({ ...payload, genreIds: [UNKNOWN_ID] })],
    ['una plataforma inexistente', (payload) => ({ ...payload, platformIds: [UNKNOWN_ID] })],
    [
      'menos de 3 preguntas',
      (payload) => ({ ...payload, questions: payload.questions.slice(0, 2) }),
    ],
    [
      'una pregunta con 3 opciones',
      (payload) => withQuestion(payload, { ...validQuestion(), options: ['Uno', 'Dos', 'Tres'] }),
    ],
    [
      'una pregunta con opciones repetidas salvo por mayúsculas',
      (payload) =>
        withQuestion(payload, { ...validQuestion(), options: ['Crono', 'CRONO', 'Lucca', 'Frog'] }),
    ],
    [
      'una pregunta sin opción correcta',
      (payload) => {
        const { text, options: questionOptions } = validQuestion();
        return withQuestion(payload, { text, options: questionOptions });
      },
    ],
    [
      'una pregunta con la opción correcta fuera de rango',
      (payload) => withQuestion(payload, { ...validQuestion(), correctOption: 4 }),
    ],
    [
      'una pregunta sin texto',
      (payload) => withQuestion(payload, { ...validQuestion(), text: '' }),
    ],
  ])('rechaza %s', async (_case, change) => {
    await expectRejected(change(validGamePayload(options)));
  });

  it('acepta el año actual según el reloj', async () => {
    await request(testApp.server)
      .post('/api/admin/games')
      .set('Cookie', adminCookie)
      .send(validGamePayload(options, { year: 2026 }))
      .expect(201);
  });
});
