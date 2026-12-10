import { faker } from '@faker-js/faker';
import request from 'supertest';
import { PasswordHasher } from '../src/auth/password-hasher.js';
import { Role } from '../src/generated/prisma/client.js';
import { seedUsers, type SeedEnv } from '../src/seed/seed-users.js';
import { createTestApp, type TestApp } from './utils/app.js';
import { resetDatabase } from './utils/database.js';

describe('Seed de usuarios (e2e)', () => {
  let testApp: TestApp;
  let hasher: PasswordHasher;

  beforeAll(async () => {
    testApp = await createTestApp();
    hasher = testApp.app.get(PasswordHasher);
  });

  afterAll(async () => {
    await testApp.app.close();
  });

  beforeEach(async () => {
    await resetDatabase(testApp.prisma);
  });

  const seedEnv = (): SeedEnv => ({
    SEED_ADMIN_USERNAME: 'Admin',
    SEED_ADMIN_PASSWORD: faker.internet.password({ length: 12 }),
    SEED_ADMIN2_USERNAME: 'admin2',
    SEED_ADMIN2_PASSWORD: faker.internet.password({ length: 12 }),
    SEED_USER_USERNAME: 'jugador',
    SEED_USER_PASSWORD: faker.internet.password({ length: 12 }),
  });

  const login = (username: string | undefined, password: string | undefined) =>
    request(testApp.server).post('/api/auth/login').send({ username, password });

  it('crea los dos administradores y el usuario común, y los tres pueden iniciar sesión', async () => {
    const env = seedEnv();

    await seedUsers(testApp.prisma, hasher, env);

    const admin = await login(env.SEED_ADMIN_USERNAME, env.SEED_ADMIN_PASSWORD).expect(200);
    const admin2 = await login(env.SEED_ADMIN2_USERNAME, env.SEED_ADMIN2_PASSWORD).expect(200);
    const user = await login(env.SEED_USER_USERNAME, env.SEED_USER_PASSWORD).expect(200);
    expect(admin.body).toMatchObject({ username: 'admin', role: Role.ADMIN });
    expect(admin2.body).toMatchObject({ username: 'admin2', role: Role.ADMIN });
    expect(user.body).toMatchObject({ username: 'jugador', role: Role.USER });
  });

  it('se puede correr dos veces sin duplicar ni fallar', async () => {
    const env = seedEnv();

    await seedUsers(testApp.prisma, hasher, env);
    await seedUsers(testApp.prisma, hasher, env);

    expect(await testApp.prisma.user.count()).toBe(3);
  });

  it.each([
    'SEED_ADMIN_USERNAME',
    'SEED_ADMIN_PASSWORD',
    'SEED_ADMIN2_USERNAME',
    'SEED_ADMIN2_PASSWORD',
    'SEED_USER_USERNAME',
    'SEED_USER_PASSWORD',
  ])('sin %s falla nombrando la variable y no crea ninguna cuenta', async (missing) => {
    const env = { ...seedEnv(), [missing]: undefined };

    await expect(seedUsers(testApp.prisma, hasher, env)).rejects.toThrow(missing);
    expect(await testApp.prisma.user.count()).toBe(0);
  });
});
