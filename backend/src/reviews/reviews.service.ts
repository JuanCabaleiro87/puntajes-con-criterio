import { ConflictException, ForbiddenException, Injectable } from '@nestjs/common';
import { Clock } from '../clock/clock.js';
import { assertActiveGame } from '../games/active-game.js';
import { RatingStatus, ReviewStatus } from '../generated/prisma/client.js';
import { isUniqueViolation } from '../prisma/prisma-errors.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { MyReviewDto } from './dto/my-review.dto.js';
import type { PublicReviewPageDto } from './dto/public-review.dto.js';
import type { WriteReviewDto } from './dto/write-review.dto.js';
import { REVIEWS_PAGE_SIZE } from './review-rules.js';

const ALREADY_REVIEWED = 'Ya tenés una reseña de este juego pendiente o publicada.';
const NOT_RATED =
  'La reseña acompaña a tu puntaje publicado: primero calificá el juego y, si tu calificación quedó en revisión, esperá a que la aprueben.';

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
    // Solo con la calificación publicada: una en revisión o rechazada todavía no cuenta (RN-16).
    const rating = await this.prisma.rating.findFirst({
      where: { userId, gameId, status: RatingStatus.PUBLISHED },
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

  /** Las reseñas aprobadas del juego, de la aprobada más recientemente a la más vieja. */
  async approved(gameId: string, page: number): Promise<PublicReviewPageDto> {
    await assertActiveGame(this.prisma, gameId);
    const where = { status: ReviewStatus.APPROVED, rating: { gameId } };
    const [reviews, total] = await this.prisma.$transaction([
      this.prisma.review.findMany({
        where,
        orderBy: [{ decidedAt: 'desc' }, { id: 'desc' }],
        skip: (page - 1) * REVIEWS_PAGE_SIZE,
        take: REVIEWS_PAGE_SIZE,
        include: { rating: { select: { score: true, user: { select: { username: true } } } } },
      }),
      this.prisma.review.count({ where }),
    ]);
    const items = reviews.map((review) => ({
      id: review.id,
      username: review.rating.user.username,
      score: review.rating.score,
      text: review.text,
      // Una reseña aprobada siempre tiene la fecha de la decisión.
      approvedAt: (review.decidedAt ?? review.createdAt).toISOString(),
    }));
    return { items, total, page, pageSize: REVIEWS_PAGE_SIZE };
  }
}
