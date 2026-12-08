import { faker } from '@faker-js/faker';
import { Controller, Get } from '@nestjs/common';
import request from 'supertest';
import { Roles } from '../src/auth/decorators.js';
import { Role } from '../src/generated/prisma/client.js';
import { createTestApp, sessionCookie, type TestApp } from './utils/app.js';
import { resetDatabase } from './utils/database.js';

/** Ruta de administración que solo existe en este test. */
@Controller('test-admin')
class AdminOnlyController {
  @Get()
  @Roles(Role.ADMIN)
  ping(): { ok: true } {
    return { ok: true };
  }
}

describe('Roles (e2e)', () => {
  let testApp: TestApp;

  beforeAll(async () => {
    testApp = await createTestApp({ controllers: [AdminOnlyController] });
  });

  afterAll(async () => {
    await testApp.app.close();
  });

  beforeEach(async () => {
    await resetDatabase(testApp.prisma);
  });

  /** Registra un usuario, le asigna el rol en la base y devuelve su cookie y su id. */
  const signUpAs = async (role: Role) => {
    const response = await request(testApp.server)
      .post('/api/auth/register')
      .send({ username: 'juan_99', password: faker.internet.password({ length: 12 }) })
      .expect(201);
    const cookie = sessionCookie(response.headers);
    if (!cookie) throw new Error('El registro no devolvió la cookie de sesión.');
    const { id } = response.body as { id: string };
    await testApp.prisma.user.update({ where: { id }, data: { role } });
    return { cookie: cookie.split(';')[0], id };
  };

  const adminRoute = (cookie: string) =>
    request(testApp.server).get('/api/test-admin').set('Cookie', cookie);

  it('un usuario con rol USER recibe 403 en una ruta de administración', async () => {
    const { cookie } = await signUpAs(Role.USER);

    await adminRoute(cookie).expect(403);
  });

  it('un usuario con rol ADMIN pasa', async () => {
    const { cookie } = await signUpAs(Role.ADMIN);

    await adminRoute(cookie).expect(200, { ok: true });
  });

  it('si se le quita el rol ADMIN durante la sesión, el siguiente request recibe 403', async () => {
    const { cookie, id } = await signUpAs(Role.ADMIN);
    await adminRoute(cookie).expect(200);

    await testApp.prisma.user.update({ where: { id }, data: { role: Role.USER } });

    await adminRoute(cookie).expect(403);
  });
});
