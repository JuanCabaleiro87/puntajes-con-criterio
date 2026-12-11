import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { type Rating, RatingStatus } from '../../generated/prisma/client.js';
import { MAX_SCORE, MIN_SCORE } from '../rating-rules.js';

export const MY_RATING_STATUSES = [
  'NONE',
  RatingStatus.PUBLISHED,
  RatingStatus.IN_REVIEW,
  RatingStatus.REJECTED,
] as const;
export type MyRatingStatus = (typeof MY_RATING_STATUSES)[number];

/** La última calificación del usuario de la sesión en un juego, o NONE si nunca calificó. */
export class MyRatingDto {
  @ApiProperty({ enum: MY_RATING_STATUSES, enumName: 'MyRatingStatus' })
  status!: MyRatingStatus;

  @ApiPropertyOptional({ minimum: MIN_SCORE, maximum: MAX_SCORE, example: 85 })
  score?: number;

  @ApiPropertyOptional({ format: 'date-time' })
  ratedAt?: string;

  @ApiPropertyOptional({ description: 'El motivo del rechazo, solo si fue rechazada.' })
  rejectionReason?: string;

  static from(
    rating: Pick<Rating, 'status' | 'score' | 'createdAt' | 'rejectionReason'> | null,
  ): MyRatingDto {
    if (!rating) return { status: 'NONE' };
    return {
      status: rating.status,
      score: rating.score,
      ratedAt: rating.createdAt.toISOString(),
      ...(rating.rejectionReason ? { rejectionReason: rating.rejectionReason } : {}),
    };
  }
}
