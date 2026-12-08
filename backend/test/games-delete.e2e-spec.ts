import request from 'supertest';
import { Role } from '../src/generated/prisma/client.js';
import { createTestApp, type TestApp } from './utils/app.js';
import { signInAs } from './utils/auth.js';
import { type CatalogOptions, createCatalogOptions, insertGame } from './utils/catalog.js';
import { resetDatabase } from './utils/database.js';

describe('Baja lógica de un juego (e2e)', () => {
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

  const remove = (id: string, cookie = adminCookie) =>
    request(testApp.server).delete(`/api/admin/games/${id}`).set('Cookie', cookie);

  it('marca el juego como dado de baja, lo conserva en la base y lo saca del catálogo', async () => {
    const game = await insertGame(testApp.prisma, options, { name: 'Doom' });

    await remove(game.id).expect(204);

    const saved = await testApp.prisma.game.findUniqueOrThrow({ where: { id: game.id } });
    expect(saved.deletedAt).toBeInstanceOf(Date);
    expect(await testApp.prisma.question.count({ where: { gameId: game.id } })).toBe(3);
    await request(testApp.server).get(`/api/games/${game.id}`).expect(404);
    const list = await request(testApp.server).get('/api/games').expect(200);
    expect(list.body).toMatchObject({ items: [], total: 0 });
  });

  it('una segunda baja responde 404', async () => {
    const game = await insertGame(testApp.prisma, options, { name: 'Doom' });
    await remove(game.id).expect(204);

    await remove(game.id).expect(404);
  });

  it('un juego inexistente responde 404', async () => {
    await remove(crypto.randomUUID()).expect(404);
  });

  it('un usuario común recibe 403 y el juego sigue activo', async () => {
    const game = await insertGame(testApp.prisma, options, { name: 'Doom' });
    const userCookie = await signInAs(testApp, Role.USER);

    await remove(game.id, userCookie).expect(403);

    await request(testApp.server).get(`/api/games/${game.id}`).expect(200);
  });
});
