import { ConflictException } from '@nestjs/common';
import { Role } from '../src/generated/prisma/client.js';
import { ReviewsService } from '../src/reviews/reviews.service.js';
import { createTestApp, type TestApp } from './utils/app.js';
import { signInAs } from './utils/auth.js';
import { createCatalogOptions, insertGame } from './utils/catalog.js';
import { resetDatabase } from './utils/database.js';
import { insertRating, userIdOf } from './utils/ratings.js';
import { reviewText } from './utils/reviews.js';

describe('Reseñas con pedidos simultáneos (e2e)', () => {
  let testApp: TestApp;
  let reviews: ReviewsService;
  let gameId: string;
  let userId: string;

  beforeAll(async () => {
    testApp = await createTestApp();
    reviews = testApp.app.get(ReviewsService);
  });

  afterAll(async () => {
    await testApp.app.close();
  });

  beforeEach(async () => {
    await resetDatabase(testApp.prisma);
    const options = await createCatalogOptions(testApp.prisma);
    gameId = (await insertGame(testApp.prisma, options, { name: 'Celeste' })).id;
    userId = await userIdOf(testApp, await signInAs(testApp, Role.USER));
    await insertRating(testApp.prisma, { userId, gameId, score: 85 });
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
});
