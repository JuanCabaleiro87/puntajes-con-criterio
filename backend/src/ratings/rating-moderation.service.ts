import { Injectable } from '@nestjs/common';
import { RatingStatus } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { RatingDecisionDto, RejectRatingDto } from './dto/decide-rating.dto.js';
import type { InReviewRatingPageDto } from './dto/in-review-rating.dto.js';
import { IN_REVIEW_PAGE_SIZE } from './rating-rules.js';

/** La moderación de las calificaciones atípicas (RN-15, RN-16): solo la usan los administradores. */
@Injectable()
export class RatingModerationService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Las en revisión de juegos activos, de la más vieja a la más nueva. El promedio del juego es
   * justo el de las demás: la que está en revisión no cuenta.
   */
  async inReview(adminId: string, page: number): Promise<InReviewRatingPageDto> {
    const where = { status: RatingStatus.IN_REVIEW, game: { deletedAt: null } };
    const [ratings, total] = await this.prisma.$transaction([
      this.prisma.rating.findMany({
        where,
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        skip: (page - 1) * IN_REVIEW_PAGE_SIZE,
        take: IN_REVIEW_PAGE_SIZE,
        include: {
          user: { select: { username: true } },
          game: { select: { id: true, name: true, averageScore: true, ratingCount: true } },
        },
      }),
      this.prisma.rating.count({ where }),
    ]);
    const items = ratings.map((rating) => ({
      id: rating.id,
      game: rating.game,
      username: rating.user.username,
      score: rating.score,
      justification: rating.justification ?? '',
      createdAt: rating.createdAt.toISOString(),
      mine: rating.userId === adminId,
    }));
    return { items, total, page, pageSize: IN_REVIEW_PAGE_SIZE };
  }

  approve(adminId: string, ratingId: string): Promise<RatingDecisionDto> {
    throw new Error(`Sin implementar: ${adminId} ${ratingId}`);
  }

  reject(adminId: string, ratingId: string, input: RejectRatingDto): Promise<RatingDecisionDto> {
    throw new Error(`Sin implementar: ${adminId} ${ratingId} ${input.reason}`);
  }
}
