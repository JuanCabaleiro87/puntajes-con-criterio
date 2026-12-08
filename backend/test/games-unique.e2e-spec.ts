import request from 'supertest';
import { Role } from '../src/generated/prisma/client.js';
import { createTestApp, type TestApp } from './utils/app.js';
import { signInAs } from './utils/auth.js';
import { type CatalogOptions, createCatalogOptions, validGamePayload } from './utils/catalog.js';
import { resetDatabase } from './utils/database.js';

describe('Juegos únicos por nombre y año (e2e)', () => {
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

  const createGame = (name: string, year: number) =>
    request(testApp.server)
      .post('/api/admin/games')
      .set('Cookie', adminCookie)
      .send(validGamePayload(options, { name, year }));

  it('rechaza con 409 el mismo nombre y año sin distinguir mayúsculas', async () => {
    await createGame('Doom', 1993).expect(201);

    const response = await createGame('  DOOM ', 1993).expect(409);

    expect(response.body).toMatchObject({ message: 'Ya existe un juego con ese nombre y año.' });
    expect(await testApp.prisma.game.count()).toBe(1);
  });

  it('acepta un remake con el mismo nombre y otro año', async () => {
    await createGame('Resident Evil', 1996).expect(201);

    await createGame('Resident Evil', 2002).expect(201);
  });

  it('acepta el nombre de un juego dado de baja', async () => {
    const first = await createGame('Doom', 1993).expect(201);
    const { id } = first.body as { id: string };
    await testApp.prisma.game.update({ where: { id }, data: { deletedAt: new Date() } });

    await createGame('Doom', 1993).expect(201);
  });
});
