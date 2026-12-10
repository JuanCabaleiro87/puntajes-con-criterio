import { ConflictException, ForbiddenException, Injectable } from '@nestjs/common';
import { Clock } from '../clock/clock.js';
import { assertActiveGame } from '../games/active-game.js';
import { ReviewStatus } from '../generated/prisma/client.js';
import { isUniqueViolation } from '../prisma/prisma-errors.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { MyReviewDto } from './dto/my-review.dto.js';
import type { WriteReviewDto } from './dto/write-review.dto.js';

const ALREADY_REVIEWED = 'Ya tenés una reseña de este juego pendiente o publicada.';
const NOT_RATED = 'Primero calificá el juego: la reseña acompaña a tu puntaje.';

/** Las reseñas de quien calificó un juego (RN-11). */
@Injectable()
export class ReviewsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: Clock,
  ) {}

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

  /** Registra una reseña pendiente de quien calificó el juego. */
  async write(userId: string, gameId: string, { text }: WriteReviewDto): Promise<MyReviewDto> {
    await assertActiveGame(this.prisma, gameId);
    const rating = await this.prisma.rating.findUnique({
      where: { userId_gameId: { userId, gameId } },
      select: { id: true },
    });
    if (!rating) throw new ForbiddenException(NOT_RATED);
    try {
      const review = await this.prisma.review.create({
        data: {
          ratingId: rating.id,
          text,
          status: ReviewStatus.PENDING,
          createdAt: this.clock.now(),
        },
      });
      return MyReviewDto.from(review);
    } catch (error) {
      // Una vigente (pendiente o aprobada) por calificación: el índice único parcial lo garantiza,
      // también con envíos simultáneos. Las rechazadas no cuentan.
      if (isUniqueViolation(error)) throw new ConflictException(ALREADY_REVIEWED);
      throw error;
    }
  }
}
