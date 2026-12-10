import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import type { Review } from '../../generated/prisma/client.js';

export const MY_REVIEW_STATUSES = ['NONE', 'PENDING', 'APPROVED', 'REJECTED'] as const;
export type MyReviewStatus = (typeof MY_REVIEW_STATUSES)[number];

/** La última reseña del usuario de la sesión en un juego, o NONE si nunca escribió una. */
export class MyReviewDto {
  @ApiProperty({ enum: MY_REVIEW_STATUSES, enumName: 'MyReviewStatus' })
  status!: MyReviewStatus;

  @ApiPropertyOptional()
  text?: string;

  @ApiPropertyOptional({ description: 'El motivo del rechazo, solo si fue rechazada.' })
  rejectionReason?: string;

  @ApiPropertyOptional({ format: 'date-time' })
  createdAt?: string;

  static from(
    review: Pick<Review, 'status' | 'text' | 'rejectionReason' | 'createdAt'> | null,
  ): MyReviewDto {
    if (!review) return { status: 'NONE' };
    return {
      status: review.status,
      text: review.text,
      ...(review.rejectionReason ? { rejectionReason: review.rejectionReason } : {}),
      createdAt: review.createdAt.toISOString(),
    };
  }
}
