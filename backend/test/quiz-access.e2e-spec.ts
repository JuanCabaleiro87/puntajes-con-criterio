import request from 'supertest';
import { Role } from '../src/generated/prisma/client.js';
import { createTestApp, type TestApp } from './utils/app.js';
import { signInAs } from './utils/auth.js';
import { type CatalogOptions, createCatalogOptions, insertGame } from './utils/catalog.js';
import { resetDatabase } from './utils/database.js';

describe('Acceso al quiz (e2e)', () => {
  let testApp: TestApp;
  let options: CatalogOptions;

  beforeAll(async () => {
    testApp = await createTestApp();
  });

  afterAll(async () => {
    await testApp.app.close();
  });

  beforeEach(async () => {
    await resetDatabase(testApp.prisma);
    options = await createCatalogOptions(testApp.prisma);
  });

  const quizPath = (gameId: string) => `/api/games/${gameId}/quiz`;

  it('sin sesión responde 401', async () => {
    const game = await insertGame(testApp.prisma, options, { name: 'Doom' });

    await request(testApp.server).get(quizPath(game.id)).expect(401);
  });

  it('un juego que no existe responde 404', async () => {
    const cookie = await signInAs(testApp, Role.USER);

    await request(testApp.server)
      .get(quizPath('6f1c3a52-8d2e-4b7a-9c1f-2e3d4a5b6c7d'))
      .set('Cookie', cookie)
      .expect(404);
  });

  it('un id que no es un UUID responde 404', async () => {
    const cookie = await signInAs(testApp, Role.USER);

    await request(testApp.server).get(quizPath('no-es-un-uuid')).set('Cookie', cookie).expect(404);
  });

  it('un juego dado de baja responde 404', async () => {
    const cookie = await signInAs(testApp, Role.USER);
    const game = await insertGame(testApp.prisma, options, { name: 'Doom', deletedAt: new Date() });

    await request(testApp.server).get(quizPath(game.id)).set('Cookie', cookie).expect(404);
  });

  it.each([Role.USER, Role.ADMIN])(
    'quien nunca lo intentó (rol %s) lo tiene disponible',
    async (role) => {
      const cookie = await signInAs(testApp, role);
      const game = await insertGame(testApp.prisma, options, { name: 'Doom' });

      const response = await request(testApp.server)
        .get(quizPath(game.id))
        .set('Cookie', cookie)
        .expect(200);

      expect(response.body).toEqual({ status: 'AVAILABLE' });
    },
  );
});
