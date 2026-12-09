import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import type { Rating } from '../../generated/prisma/client.js';
import { MAX_SCORE, MIN_SCORE } from '../rating-rules.js';

/** La calificación del usuario de la sesión en un juego, si ya lo calificó. */
export class MyRatingDto {
  @ApiProperty({ description: 'Si el usuario ya calificó el juego.' })
  rated!: boolean;

  @ApiPropertyOptional({ minimum: MIN_SCORE, maximum: MAX_SCORE, example: 85 })
  score?: number;

  @ApiPropertyOptional({ format: 'date-time' })
  ratedAt?: string;

  static from(rating: Pick<Rating, 'score' | 'createdAt'> | null): MyRatingDto {
    if (!rating) return { rated: false };
    return { rated: true, score: rating.score, ratedAt: rating.createdAt.toISOString() };
  }
}
