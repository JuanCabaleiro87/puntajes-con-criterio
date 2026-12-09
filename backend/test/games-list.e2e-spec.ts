import request from 'supertest';
import { createTestApp, type TestApp } from './utils/app.js';
import { type CatalogOptions, createCatalogOptions, insertGame } from './utils/catalog.js';
import { resetDatabase } from './utils/database.js';

interface GamePage {
  items: { id: string; name: string; averageScore: number | null }[];
  total: number;
  page: number;
  pageSize: number;
}

describe('Listado público de juegos (e2e)', () => {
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

  /** Crea `count` juegos llamados "Juego 01", "Juego 02", etc., en orden inverso para probar el orden. */
  const insertNumberedGames = async (count: number) => {
    for (let index = count; index >= 1; index--) {
      await insertGame(testApp.prisma, options, {
        name: `Juego ${String(index).padStart(2, '0')}`,
      });
    }
  };

  const list = (query = '') => request(testApp.server).get(`/api/games${query}`);

  it('sin sesión devuelve la página 1 con 20 juegos por defecto y el total', async () => {
    await insertNumberedGames(25);

    const response = await list().expect(200);

    const body = response.body as GamePage;
    expect(body).toMatchObject({ total: 25, page: 1, pageSize: 20 });
    expect(body.items).toHaveLength(20);
    expect(body.items[0]).toMatchObject({ name: 'Juego 01', averageScore: null, ratingCount: 0 });
  });

  it('devuelve la página y el tamaño pedidos', async () => {
    await insertNumberedGames(25);

    const response = await list('?page=2&pageSize=10').expect(200);

    const body = response.body as GamePage;
    expect(body).toMatchObject({ total: 25, page: 2, pageSize: 10 });
    expect(body.items.map(({ name }) => name)).toEqual(
      Array.from({ length: 10 }, (_, index) => `Juego ${index + 11}`),
    );
  });

  it('ordena por nombre sin distinguir mayúsculas', async () => {
    for (const name of ['Zelda', 'doom', 'Celeste']) {
      await insertGame(testApp.prisma, options, { name });
    }

    const response = await list().expect(200);

    expect((response.body as GamePage).items.map(({ name }) => name)).toEqual([
      'Celeste',
      'doom',
      'Zelda',
    ]);
  });

  it.each(['?pageSize=15', '?page=0', '?page=abc'])('rechaza con 400 %s', async (query) => {
    await list(query).expect(400);
  });

  it('una página fuera de rango viene vacía, con el total real', async () => {
    await insertNumberedGames(3);

    const response = await list('?page=5').expect(200);

    expect(response.body).toMatchObject({ items: [], total: 3, page: 5 });
  });

  it('no muestra ni cuenta los juegos dados de baja', async () => {
    await insertGame(testApp.prisma, options, { name: 'Activo' });
    await insertGame(testApp.prisma, options, { name: 'Borrado', deletedAt: new Date() });

    const response = await list().expect(200);

    const body = response.body as GamePage;
    expect(body.total).toBe(1);
    expect(body.items.map(({ name }) => name)).toEqual(['Activo']);
  });

  describe('orden por promedio', () => {
    /** Los nombres del listado completo, en el orden en que llegan. */
    const listedNames = async () => {
      const response = await list().expect(200);
      return (response.body as GamePage).items.map(({ name }) => name);
    };

    it('ordena de mayor a menor promedio, con los juegos sin calificaciones al final por nombre', async () => {
      await insertGame(testApp.prisma, options, { name: 'Braid' });
      await insertGame(testApp.prisma, options, {
        name: 'Asteroids',
        averageScore: 70,
        ratingCount: 2,
      });
      await insertGame(testApp.prisma, options, { name: 'Anodyne' });
      await insertGame(testApp.prisma, options, {
        name: 'Zelda',
        averageScore: 90,
        ratingCount: 1,
      });

      expect(await listedNames()).toEqual(['Zelda', 'Asteroids', 'Anodyne', 'Braid']);
    });

    it('a igual promedio, ordena por nombre', async () => {
      await insertGame(testApp.prisma, options, {
        name: 'Metroid',
        averageScore: 80,
        ratingCount: 1,
      });
      await insertGame(testApp.prisma, options, {
        name: 'castlevania',
        averageScore: 80,
        ratingCount: 3,
      });

      expect(await listedNames()).toEqual(['castlevania', 'Metroid']);
    });

    it('usa el promedio exacto, no el redondeado', async () => {
      await insertGame(testApp.prisma, options, {
        name: 'Alpha',
        averageScore: 80.4,
        ratingCount: 5,
      });
      await insertGame(testApp.prisma, options, {
        name: 'Beta',
        averageScore: 80.6,
        ratingCount: 5,
      });

      expect(await listedNames()).toEqual(['Beta', 'Alpha']);
    });
  });
});
