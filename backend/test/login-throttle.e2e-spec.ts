import { faker } from '@faker-js/faker';
import request from 'supertest';
import { createTestApp, type TestApp } from './utils/app.js';
import { resetDatabase } from './utils/database.js';

const LOGIN_ATTEMPTS_PER_MINUTE = 5;

// App propia: el contador del throttler vive en memoria y no tiene que frenar a los demás tests.
describe('Límite de intentos de inicio de sesión (e2e)', () => {
  let testApp: TestApp;

  beforeAll(async () => {
    testApp = await createTestApp();
    await resetDatabase(testApp.prisma);
  });

  afterAll(async () => {
    await testApp.app.close();
  });

  it('responde 429 a partir del sexto intento en un minuto', async () => {
    const attempt = () =>
      request(testApp.server)
        .post('/api/auth/login')
        .send({ username: 'nadie', password: faker.internet.password({ length: 12 }) });

    for (let i = 0; i < LOGIN_ATTEMPTS_PER_MINUTE; i++) {
      await attempt().expect(401);
    }

    await attempt().expect(429);
  });
});
