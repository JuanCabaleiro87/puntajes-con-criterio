import { faker } from '@faker-js/faker';
import request from 'supertest';
import { createTestApp, sessionCookie, type TestApp } from './utils/app.js';
import { resetDatabase } from './utils/database.js';

const SEVEN_DAYS_IN_SECONDS = 7 * 24 * 60 * 60;
const password = () => faker.internet.password({ length: 12 });

describe('Autenticación (e2e)', () => {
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

  const register = (body: object) => request(testApp.server).post('/api/auth/register').send(body);
  const login = (body: object) => request(testApp.server).post('/api/auth/login').send(body);

  describe('POST /api/auth/login', () => {
    const credentials = { username: 'juan_99', password: password() };

    beforeEach(async () => {
      await register(credentials).expect(201);
    });

    it('inicia sesión sin distinguir mayúsculas en el usuario y setea la cookie', async () => {
      const response = await login({ ...credentials, username: 'JUAN_99' }).expect(200);

      expect(response.body).toEqual({
        id: expect.any(String) as string,
        username: 'juan_99',
        role: 'USER',
      });
      expect(sessionCookie(response.headers)).toContain('HttpOnly');
    });

    it('responde 401 con el mismo mensaje si el usuario no existe o la contraseña es incorrecta', async () => {
      const unknownUser = await login({ username: 'nadie', password: password() }).expect(401);
      const wrongPassword = await login({ username: 'juan_99', password: password() }).expect(401);

      expect(unknownUser.body).toEqual(wrongPassword.body);
      expect(sessionCookie(unknownUser.headers)).toBeUndefined();
      expect(sessionCookie(wrongPassword.headers)).toBeUndefined();
    });
  });

  describe('POST /api/auth/register', () => {
    it('crea la cuenta con rol USER, inicia sesión y no devuelve el hash', async () => {
      const response = await register({ username: 'juan_99', password: password() }).expect(201);

      expect(response.body).toEqual({
        id: expect.any(String) as string,
        username: 'juan_99',
        role: 'USER',
      });
      expect(JSON.stringify(response.body)).not.toContain('argon2');
    });

    it('setea la cookie de sesión httpOnly, SameSite=Lax y de 7 días', async () => {
      const response = await register({ username: 'juan_99', password: password() });
      const cookie = sessionCookie(response.headers);

      expect(cookie).toBeDefined();
      expect(cookie).toContain('HttpOnly');
      expect(cookie).toContain('SameSite=Lax');
      expect(cookie).toContain(`Max-Age=${SEVEN_DAYS_IN_SECONDS}`);
    });

    it('guarda el usuario en minúsculas y solo el hash de la contraseña', async () => {
      await register({ username: 'Juan_99', password: password() }).expect(201);

      const user = await testApp.prisma.user.findUniqueOrThrow({ where: { username: 'juan_99' } });
      expect(user.passwordHash).toMatch(/^\$argon2id\$/);
    });

    it('responde 400 con un mensaje por cada campo inválido', async () => {
      const response = await register({
        username: 'jo',
        password: faker.internet.password({ length: 5 }),
      }).expect(400);
      const { message } = response.body as { message: string[] };

      expect(message).toHaveLength(2);
      expect(await testApp.prisma.user.count()).toBe(0);
    });

    it('rechaza usuarios con caracteres fuera de letras, números y guión bajo', async () => {
      await register({ username: 'juan perez', password: password() }).expect(400);
    });

    it('rechaza con 400 un pedido que intenta elegir el rol', async () => {
      await register({ username: 'juan_99', password: password(), role: 'ADMIN' }).expect(400);

      expect(await testApp.prisma.user.count()).toBe(0);
    });

    it('responde 409 si el usuario ya existe, sin distinguir mayúsculas', async () => {
      await register({ username: 'juan', password: password() }).expect(201);

      await register({ username: 'Juan', password: password() }).expect(409);
      expect(await testApp.prisma.user.count()).toBe(1);
    });
  });
});
