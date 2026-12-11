import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsString, Length } from 'class-validator';
import { RatingStatus } from '../../generated/prisma/client.js';
import { trim } from '../../games/dto/transforms.js';
import { MAX_REJECTION_REASON_LENGTH, MIN_REJECTION_REASON_LENGTH } from '../rating-rules.js';

const DECISIONS = [RatingStatus.PUBLISHED, RatingStatus.REJECTED] as const;
export type RatingDecision = (typeof DECISIONS)[number];

/** El estado en que quedó una calificación atípica después de decidirla. */
export class RatingDecisionDto {
  @ApiProperty({ enum: DECISIONS, enumName: 'RatingDecision' })
  status!: RatingDecision;
}

/** El motivo del rechazo de una calificación atípica, que después ve el autor. */
export class RejectRatingDto {
  @ApiProperty({
    minLength: MIN_REJECTION_REASON_LENGTH,
    maxLength: MAX_REJECTION_REASON_LENGTH,
  })
  @Transform(trim)
  @IsString({ message: 'El motivo tiene que ser texto.' })
  @Length(MIN_REJECTION_REASON_LENGTH, MAX_REJECTION_REASON_LENGTH, {
    message: `El motivo tiene que tener entre ${MIN_REJECTION_REASON_LENGTH} y ${MAX_REJECTION_REASON_LENGTH} caracteres.`,
  })
  reason!: string;
}
