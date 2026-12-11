import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { isUUID } from 'class-validator';
import { Clock } from '../clock/clock.js';
import { RatingStatus } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type {
  RatingDecision,
  RatingDecisionDto,
  RejectRatingDto,
} from './dto/decide-rating.dto.js';
import type { InReviewRatingPageDto } from './dto/in-review-rating.dto.js';
import { lockActiveGame, refreshGameAverage } from './game-average.js';
import { IN_REVIEW_PAGE_SIZE } from './rating-rules.js';

export const RATING_NOT_FOUND = 'No existe esa calificación.';
export const OWN_RATING = 'Tu propia calificación la tiene que revisar otro admin.';
export const ALREADY_DECIDED = 'Esa calificación ya fue decidida.';

/** La moderación de las calificaciones atípicas (RN-15, RN-16): solo la usan los administradores. */
@Injectable()
export class RatingModerationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: Clock,
  ) {}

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

  /** Publica una calificación en revisión: desde ahora entra al promedio del juego. */
  approve(adminId: string, ratingId: string): Promise<RatingDecisionDto> {
    return this.decide(adminId, ratingId, RatingStatus.PUBLISHED);
  }

  /** Rechaza una calificación en revisión con un motivo que después ve el autor. */
  reject(adminId: string, ratingId: string, input: RejectRatingDto): Promise<RatingDecisionDto> {
    return this.decide(adminId, ratingId, RatingStatus.REJECTED, input.reason);
  }

  /**
   * Nadie decide sobre lo propio. Con el juego bloqueado, la actualización exige que siga en
   * revisión: si otro admin la decidió antes, no cambia nada y responde 409. Aprobar recalcula
   * el promedio; rechazar no, porque nunca contó.
   */
  private async decide(
    adminId: string,
    ratingId: string,
    status: RatingDecision,
    rejectionReason?: string,
  ): Promise<RatingDecisionDto> {
    const rating = isUUID(ratingId)
      ? await this.prisma.rating.findFirst({
          where: { id: ratingId, game: { deletedAt: null } },
          select: { userId: true, gameId: true },
        })
      : null;
    if (!rating) throw new NotFoundException(RATING_NOT_FOUND);
    if (rating.userId === adminId) throw new ForbiddenException(OWN_RATING);

    await this.prisma.$transaction(async (tx) => {
      await lockActiveGame(tx, rating.gameId);
      const { count } = await tx.rating.updateMany({
        where: { id: ratingId, status: RatingStatus.IN_REVIEW },
        data: { status, rejectionReason, decidedAt: this.clock.now(), decidedById: adminId },
      });
      if (count === 0) throw new ConflictException(ALREADY_DECIDED);
      if (status === RatingStatus.PUBLISHED) await refreshGameAverage(tx, rating.gameId);
    });
    return { status };
  }
}
