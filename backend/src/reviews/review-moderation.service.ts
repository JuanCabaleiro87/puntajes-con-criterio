import { Injectable } from '@nestjs/common';
import { ReviewStatus } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { RejectReviewDto, ReviewDecisionDto } from './dto/decide-review.dto.js';
import type { PendingReviewPageDto } from './dto/pending-review.dto.js';
import { PENDING_PAGE_SIZE } from './review-rules.js';

/** La moderación de reseñas (RN-12): solo la usan los administradores. */
@Injectable()
export class ReviewModerationService {
  constructor(private readonly prisma: PrismaService) {}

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

  approve(adminId: string, reviewId: string): Promise<ReviewDecisionDto> {
    throw new Error(`Sin implementar: ${adminId} ${reviewId}`);
  }

  reject(adminId: string, reviewId: string, input: RejectReviewDto): Promise<ReviewDecisionDto> {
    throw new Error(`Sin implementar: ${adminId} ${reviewId} ${input.reason}`);
  }
}
