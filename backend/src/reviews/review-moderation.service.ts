import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { isUUID } from 'class-validator';
import { Clock } from '../clock/clock.js';
import { ReviewStatus } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type {
  RejectReviewDto,
  ReviewDecision,
  ReviewDecisionDto,
} from './dto/decide-review.dto.js';
import type { PendingReviewPageDto } from './dto/pending-review.dto.js';
import { PENDING_PAGE_SIZE } from './review-rules.js';

export const REVIEW_NOT_FOUND = 'No existe esa reseña.';
export const OWN_REVIEW = 'Tu propia reseña la tiene que revisar otro admin.';
export const ALREADY_DECIDED = 'Esa reseña ya fue decidida.';

/** La moderación de reseñas (RN-12): solo la usan los administradores. */
@Injectable()
export class ReviewModerationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: Clock,
  ) {}

  /** Las pendientes de juegos activos, de la más vieja a la más nueva. */
  async pending(adminId: string, page: number): Promise<PendingReviewPageDto> {
    const where = { status: ReviewStatus.PENDING, rating: { game: { deletedAt: null } } };
    const [reviews, total] = await this.prisma.$transaction([
      this.prisma.review.findMany({
        where,
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        skip: (page - 1) * PENDING_PAGE_SIZE,
        take: PENDING_PAGE_SIZE,
        include: {
          rating: {
            select: {
              score: true,
              user: { select: { id: true, username: true } },
              game: { select: { id: true, name: true } },
            },
          },
        },
      }),
      this.prisma.review.count({ where }),
    ]);
    const items = reviews.map(({ id, text, createdAt, rating }) => ({
      id,
      game: rating.game,
      username: rating.user.username,
      score: rating.score,
      text,
      createdAt: createdAt.toISOString(),
      mine: rating.user.id === adminId,
    }));
    return { items, total, page, pageSize: PENDING_PAGE_SIZE };
  }

  /** Aprueba una pendiente: desde ahora aparece en el detalle del juego. */
  approve(adminId: string, reviewId: string): Promise<ReviewDecisionDto> {
    return this.decide(adminId, reviewId, ReviewStatus.APPROVED);
  }

  /** Rechaza una pendiente con un motivo que después ve el autor. */
  reject(adminId: string, reviewId: string, input: RejectReviewDto): Promise<ReviewDecisionDto> {
    return this.decide(adminId, reviewId, ReviewStatus.REJECTED, input.reason);
  }

  /**
   * Nadie decide sobre lo propio. La actualización exige que siga pendiente: si otro admin
   * la decidió antes, no se cambia nada y responde 409.
   */
  private async decide(
    adminId: string,
    reviewId: string,
    status: ReviewDecision,
    rejectionReason?: string,
  ): Promise<ReviewDecisionDto> {
    const review = isUUID(reviewId)
      ? await this.prisma.review.findFirst({
          where: { id: reviewId, rating: { game: { deletedAt: null } } },
          select: { rating: { select: { userId: true } } },
        })
      : null;
    if (!review) throw new NotFoundException(REVIEW_NOT_FOUND);
    if (review.rating.userId === adminId) throw new ForbiddenException(OWN_REVIEW);

    const { count } = await this.prisma.review.updateMany({
      where: { id: reviewId, status: ReviewStatus.PENDING },
      data: { status, rejectionReason, decidedAt: this.clock.now(), decidedById: adminId },
    });
    if (count === 0) throw new ConflictException(ALREADY_DECIDED);
    return { status };
  }
}
