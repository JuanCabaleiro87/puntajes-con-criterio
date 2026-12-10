import { Injectable } from '@nestjs/common';
import { assertActiveGame } from '../games/active-game.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { MyReviewDto } from './dto/my-review.dto.js';

/** Las reseñas de quien calificó un juego (RN-11). */
@Injectable()
export class ReviewsService {
  constructor(private readonly prisma: PrismaService) {}

  /** La última reseña del usuario en el juego, sin modificar nada. */
  async mine(userId: string, gameId: string): Promise<MyReviewDto> {
    await assertActiveGame(this.prisma, gameId);
    const review = await this.prisma.review.findFirst({
      where: { rating: { userId, gameId } },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      select: { status: true, text: true, rejectionReason: true, createdAt: true },
    });
    return MyReviewDto.from(review);
  }
}
