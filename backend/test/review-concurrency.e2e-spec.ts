import { ConflictException } from '@nestjs/common';
import { Role } from '../src/generated/prisma/client.js';
import { ReviewModerationService } from '../src/reviews/review-moderation.service.js';
import { ReviewsService } from '../src/reviews/reviews.service.js';
import { createTestApp, type TestApp } from './utils/app.js';
import { signInAs } from './utils/auth.js';
import { createCatalogOptions, insertGame } from './utils/catalog.js';
import { resetDatabase } from './utils/database.js';
import { insertRating, userIdOf } from './utils/ratings.js';
import { insertReview, reviewText } from './utils/reviews.js';

describe('Reseñas con pedidos simultáneos (e2e)', () => {
  let testApp: TestApp;
  let reviews: ReviewsService;
  let moderation: ReviewModerationService;
  let gameId: string;
  let userId: string;
  let ratingId: string;

  beforeAll(async () => {
    testApp = await createTestApp();
    reviews = testApp.app.get(ReviewsService);
    moderation = testApp.app.get(ReviewModerationService);
  });

  afterAll(async () => {
    await testApp.app.close();
  });

  beforeEach(async () => {
    await resetDatabase(testApp.prisma);
    const options = await createCatalogOptions(testApp.prisma);
    gameId = (await insertGame(testApp.prisma, options, { name: 'Celeste' })).id;
    userId = await userIdOf(testApp, await signInAs(testApp, Role.USER));
    ratingId = (await insertRating(testApp.prisma, { userId, gameId, score: 85 })).id;
    // Directo contra el servicio, y con el pool de conexiones ya abierto: si no, el primer
    // pedido termina antes de que el otro consiga conexión y nunca se superponen.
    await Promise.all(
      [1, 2].map(() => testApp.prisma.$transaction((tx) => tx.$executeRaw`SELECT 1`)),
    );
  });

  it('dos reseñas simultáneas del mismo usuario: una se registra y la otra recibe 409', async () => {
    const results = await Promise.allSettled([
      reviews.write(userId, gameId, { text: reviewText(1) }),
      reviews.write(userId, gameId, { text: reviewText(2) }),
    ]);

    const rejected = results.filter((result) => result.status === 'rejected');
    expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    expect(rejected[0].reason).toBeInstanceOf(ConflictException);
    expect(await testApp.prisma.review.count()).toBe(1);
  });

  it('dos admins que deciden la misma reseña a la vez: una decisión vale y la otra recibe 409', async () => {
    const review = await insertReview(testApp.prisma, { ratingId });
    const [first, second] = [
      await userIdOf(testApp, await signInAs(testApp, Role.ADMIN)),
      await userIdOf(testApp, await signInAs(testApp, Role.ADMIN)),
    ];

    const results = await Promise.allSettled([
      moderation.approve(first, review.id),
      moderation.reject(second, review.id, { reason: 'Tiene spoilers del final.' }),
    ]);

    const fulfilled = results.flatMap((result) =>
      result.status === 'fulfilled' ? [result.value] : [],
    );
    const rejected = results.filter((result) => result.status === 'rejected');
    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    expect(rejected[0].reason).toBeInstanceOf(ConflictException);
    const saved = await testApp.prisma.review.findUniqueOrThrow({ where: { id: review.id } });
    expect(saved.status).toBe(fulfilled[0].status);
  });
});
