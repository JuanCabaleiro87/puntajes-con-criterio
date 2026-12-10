import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsString, Length } from 'class-validator';
import { ReviewStatus } from '../../generated/prisma/client.js';
import { trim } from '../../games/dto/transforms.js';
import { MAX_REASON_LENGTH, MIN_REASON_LENGTH } from '../review-rules.js';

const DECISIONS = [ReviewStatus.APPROVED, ReviewStatus.REJECTED] as const;
export type ReviewDecision = (typeof DECISIONS)[number];

/** El estado en que quedó una reseña después de decidirla. */
export class ReviewDecisionDto {
  @ApiProperty({ enum: DECISIONS, enumName: 'ReviewDecision' })
  status!: ReviewDecision;
}

/** El motivo de un rechazo, que después ve el autor. */
export class RejectReviewDto {
  @ApiProperty({ minLength: MIN_REASON_LENGTH, maxLength: MAX_REASON_LENGTH })
  @Transform(trim)
  @IsString({ message: 'El motivo tiene que ser texto.' })
  @Length(MIN_REASON_LENGTH, MAX_REASON_LENGTH, {
    message: `El motivo tiene que tener entre ${MIN_REASON_LENGTH} y ${MAX_REASON_LENGTH} caracteres.`,
  })
  reason!: string;
}
