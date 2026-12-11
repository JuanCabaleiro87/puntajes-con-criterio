import { ConflictException } from '@nestjs/common';
import { RatingStatus, Role } from '../src/generated/prisma/client.js';
import { RatingModerationService } from '../src/ratings/rating-moderation.service.js';
import { RatingsService } from '../src/ratings/ratings.service.js';
import { createTestApp, type TestApp } from './utils/app.js';
import { signInAs } from './utils/auth.js';
import { createCatalogOptions, insertGame } from './utils/catalog.js';
import { resetDatabase } from './utils/database.js';
import { insertPublishedRatings, insertRating, passQuiz, userIdOf } from './utils/ratings.js';

describe('Calificaciones con pedidos simultáneos (e2e)', () => {
  let testApp: TestApp;
  let ratings: RatingsService;
  let moderation: RatingModerationService;
  let gameId: string;

  beforeAll(async () => {
    testApp = await createTestApp();
    ratings = testApp.app.get(RatingsService);
    moderation = testApp.app.get(RatingModerationService);
  });

  afterAll(async () => {
    await testApp.app.close();
  });

  beforeEach(async () => {
    await resetDatabase(testApp.prisma);
    const options = await createCatalogOptions(testApp.prisma);
    gameId = (await insertGame(testApp.prisma, options, { name: 'Chrono Trigger' })).id;
    // Directo contra el servicio, y con el pool de conexiones ya abierto: si no, el primer
    // pedido termina antes de que el otro consiga conexión y nunca se superponen.
    await Promise.all(
      [1, 2].map(() => testApp.prisma.$transaction((tx) => tx.$executeRaw`SELECT 1`)),
    );
  });

  /** Un usuario nuevo con el quiz del juego aprobado. */
  async function userReadyToRate(): Promise<string> {
    const userId = await userIdOf(testApp, await signInAs(testApp, Role.USER));
    await passQuiz(testApp.prisma, userId, gameId);
    return userId;
  }

  it('dos calificaciones simultáneas del mismo usuario: una se registra y la otra recibe 409', async () => {
    const userId = await userReadyToRate();

    const results = await Promise.allSettled([
      ratings.rate(userId, gameId, { score: 85 }),
      ratings.rate(userId, gameId, { score: 40 }),
    ]);

    const rejected = results.filter((result) => result.status === 'rejected');
    expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    expect(rejected[0].reason).toBeInstanceOf(ConflictException);
    expect(await testApp.prisma.rating.count({ where: { gameId } })).toBe(1);
  });

  it('dos usuarios que califican a la vez entran los dos al promedio', async () => {
    const [first, second] = [await userReadyToRate(), await userReadyToRate()];

    await Promise.all([
      ratings.rate(first, gameId, { score: 60 }),
      ratings.rate(second, gameId, { score: 90 }),
    ]);

    const game = await testApp.prisma.game.findUniqueOrThrow({ where: { id: gameId } });
    expect(game).toMatchObject({ averageScore: 75, ratingCount: 2 });
  });

  /** Un juego con 5 publicadas de promedio 80 y un 20 en revisión: devuelve su id. */
  async function ratingInReview(): Promise<string> {
    await insertPublishedRatings(testApp.prisma, gameId, [78, 79, 80, 81, 82]);
    const author = await userIdOf(testApp, await signInAs(testApp, Role.USER));
    const rating = await insertRating(testApp.prisma, {
      userId: author,
      gameId,
      score: 20,
      status: RatingStatus.IN_REVIEW,
      justification: 'Se cuelga cada dos por tres.',
    });
    return rating.id;
  }

  const newAdmin = async () => userIdOf(testApp, await signInAs(testApp, Role.ADMIN));

  it('dos admins que deciden la misma calificación a la vez: una decisión vale y la otra recibe 409', async () => {
    const ratingId = await ratingInReview();
    const [first, second] = [await newAdmin(), await newAdmin()];

    const results = await Promise.allSettled([
      moderation.approve(first, ratingId),
      moderation.reject(second, ratingId, { reason: 'Eso habla de tu PC, no del juego.' }),
    ]);

    const fulfilled = results.flatMap((result) =>
      result.status === 'fulfilled' ? [result.value] : [],
    );
    const rejected = results.filter((result) => result.status === 'rejected');
    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    expect(rejected[0].reason).toBeInstanceOf(ConflictException);
    const saved = await testApp.prisma.rating.findUniqueOrThrow({ where: { id: ratingId } });
    expect(saved.status).toBe(fulfilled[0].status);
  });

  it('aprobar mientras otro usuario califica: el promedio final incluye las dos', async () => {
    const ratingId = await ratingInReview();
    const [admin, rater] = [await newAdmin(), await userReadyToRate()];

    await Promise.all([
      moderation.approve(admin, ratingId),
      ratings.rate(rater, gameId, { score: 90 }),
    ]);

    // 78 + 79 + 80 + 81 + 82 + 20 + 90 = 510, en 7 calificaciones.
    const game = await testApp.prisma.game.findUniqueOrThrow({ where: { id: gameId } });
    expect(game.ratingCount).toBe(7);
    expect(game.averageScore).toBeCloseTo(510 / 7);
  });
});
