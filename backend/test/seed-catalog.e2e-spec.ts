import request from 'supertest';
import { SEED_GAMES } from '../src/seed/data/games.js';
import { GENRES } from '../src/seed/data/genres.js';
import { PLATFORMS } from '../src/seed/data/platforms.js';
import { seedCatalog } from '../src/seed/seed-catalog.js';
import { createTestApp, type TestApp } from './utils/app.js';
import { resetDatabase } from './utils/database.js';

describe('Seed del catálogo (e2e)', () => {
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

  const snapshot = async () => ({
    genres: await testApp.prisma.genre.count(),
    platforms: await testApp.prisma.platform.count(),
    games: await testApp.prisma.game.count(),
    questions: await testApp.prisma.question.count(),
  });

  it('crea los géneros, las plataformas y los juegos con sus preguntas', async () => {
    await seedCatalog(testApp.prisma);

    expect(await snapshot()).toEqual({
      genres: GENRES.length,
      platforms: PLATFORMS.length,
      games: SEED_GAMES.length,
      questions: SEED_GAMES.reduce((total, game) => total + game.questions.length, 0),
    });
    const names = await testApp.prisma.genre.findMany({ select: { name: true } });
    expect(names.map(({ name }) => name)).toContain('Otro');
    const chrono = await testApp.prisma.game.findFirstOrThrow({
      where: { normalizedName: 'chrono trigger' },
      include: { genres: true, platforms: true },
    });
    expect(chrono.genres.map(({ name }) => name)).toEqual(['RPG']);
    expect(chrono.platforms).toHaveLength(5);
  });

  it('el catálogo público muestra los juegos de ejemplo', async () => {
    await seedCatalog(testApp.prisma);

    const response = await request(testApp.server).get('/api/games').expect(200);

    expect(response.body).toMatchObject({ total: SEED_GAMES.length });
  });

  it('un segundo seed no duplica nada', async () => {
    await seedCatalog(testApp.prisma);
    const first = await snapshot();

    await seedCatalog(testApp.prisma);

    expect(await snapshot()).toEqual(first);
  });

  it('no pisa lo que un administrador cambió en un juego de ejemplo', async () => {
    await seedCatalog(testApp.prisma);
    const doom = await testApp.prisma.game.findFirstOrThrow({ where: { normalizedName: 'doom' } });
    const question = await testApp.prisma.question.findFirstOrThrow({ where: { gameId: doom.id } });
    await testApp.prisma.question.update({
      where: { id: question.id },
      data: { text: '¿Pregunta editada por un admin?' },
    });
    await testApp.prisma.game.update({ where: { id: doom.id }, data: { description: 'Editada.' } });

    await seedCatalog(testApp.prisma);

    const saved = await testApp.prisma.game.findUniqueOrThrow({
      where: { id: doom.id },
      include: { questions: true },
    });
    expect(saved.description).toBe('Editada.');
    expect(saved.questions.map(({ text }) => text)).toContain('¿Pregunta editada por un admin?');
  });
});
