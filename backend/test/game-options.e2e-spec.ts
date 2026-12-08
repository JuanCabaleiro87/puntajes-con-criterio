import request from 'supertest';
import { Role } from '../src/generated/prisma/client.js';
import { createTestApp, type TestApp } from './utils/app.js';
import { signInAs } from './utils/auth.js';
import { resetDatabase } from './utils/database.js';

describe('Géneros y plataformas (e2e)', () => {
  let testApp: TestApp;

  beforeAll(async () => {
    testApp = await createTestApp();
  });

  afterAll(async () => {
    await testApp.app.close();
  });

  beforeEach(async () => {
    await resetDatabase(testApp.prisma);
    await testApp.prisma.genre.createMany({
      data: [{ name: 'RPG' }, { name: 'Acción' }, { name: 'Otro' }],
    });
    await testApp.prisma.platform.createMany({
      data: [{ name: 'SNES' }, { name: 'PC' }, { name: 'Otra' }],
    });
  });

  describe.each([
    ['géneros', '/api/admin/genres', ['Acción', 'Otro', 'RPG']],
    ['plataformas', '/api/admin/platforms', ['Otra', 'PC', 'SNES']],
  ])('%s', (_label, path, sortedNames) => {
    it('un administrador los recibe ordenados por nombre, con su id', async () => {
      const cookie = await signInAs(testApp, Role.ADMIN);

      const response = await request(testApp.server).get(path).set('Cookie', cookie).expect(200);

      const body = response.body as { id: number; name: string }[];
      expect(body.map(({ name }) => name)).toEqual(sortedNames);
      expect(body.every(({ id }) => Number.isInteger(id))).toBe(true);
    });

    it('un usuario común recibe 403', async () => {
      const cookie = await signInAs(testApp, Role.USER);

      await request(testApp.server).get(path).set('Cookie', cookie).expect(403);
    });

    it('sin sesión recibe 401', async () => {
      await request(testApp.server).get(path).expect(401);
    });
  });
});
