import { faker } from '@faker-js/faker';
import { JwtService } from '@nestjs/jwt';
import request from 'supertest';
import { createTestApp, sessionCookie, type TestApp } from './utils/app.js';
import { resetDatabase } from './utils/database.js';

describe('Sesión (e2e)', () => {
  let testApp: TestApp;

  beforeAll(async () => {
    testApp = await createTestApp();
  });

  afterAll(async () => {
    await testApp.app.close();
  });

  beforeEach(async () => {
    await resetDatabase(testApp.prisma);
  });

  /** Registra un usuario y devuelve la cookie lista para mandar en el header Cookie. */
  const signUp = async (username = 'juan_99') => {
    const response = await request(testApp.server)
      .post('/api/auth/register')
      .send({ username, password: faker.internet.password({ length: 12 }) })
      .expect(201);
    const cookie = sessionCookie(response.headers);
    if (!cookie) throw new Error('El registro no devolvió la cookie de sesión.');
    return { cookie: cookie.split(';')[0], user: response.body as { id: string; role: string } };
  };

  const me = (cookie?: string) => {
    const req = request(testApp.server).get('/api/auth/me');
    return cookie ? req.set('Cookie', cookie) : req;
  };

  it('GET /api/auth/me devuelve el usuario actual con una cookie válida', async () => {
    const { cookie, user } = await signUp();

    const response = await me(cookie).expect(200);

    expect(response.body).toEqual({ id: user.id, username: 'juan_99', role: 'USER' });
  });

  it('responde 401 sin cookie', async () => {
    await me().expect(401);
  });

  it('responde 401 con una cookie alterada', async () => {
    const { cookie } = await signUp();

    await me(`${cookie}x`).expect(401);
  });

  it('responde 401 con una sesión vencida', async () => {
    const { user } = await signUp();
    const expired = await testApp.app
      .get(JwtService)
      .signAsync({ sub: user.id, role: user.role }, { expiresIn: -60 });

    await me(`session=${expired}`).expect(401);
  });

  it('responde 401 si la cuenta se borró aunque la sesión siga vigente', async () => {
    const { cookie, user } = await signUp();
    await testApp.prisma.user.delete({ where: { id: user.id } });

    await me(cookie).expect(401);
  });

  it('POST /api/auth/logout responde 204 y borra la cookie de sesión', async () => {
    const { cookie } = await signUp();

    const response = await request(testApp.server)
      .post('/api/auth/logout')
      .set('Cookie', cookie)
      .expect(204);

    const cleared = sessionCookie(response.headers);
    expect(cleared).toMatch(/^session=;/);
    expect(cleared).toContain('Expires=Thu, 01 Jan 1970');
  });

  it('las rutas públicas siguen respondiendo sin sesión', async () => {
    await request(testApp.server).get('/api/health').expect(200);
  });
});
