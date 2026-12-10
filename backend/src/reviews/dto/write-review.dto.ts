import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsString, Length } from 'class-validator';
import { trim } from '../../games/dto/transforms.js';
import { MAX_REVIEW_LENGTH, MIN_REVIEW_LENGTH } from '../review-rules.js';

export class WriteReviewDto {
  @ApiProperty({ minLength: MIN_REVIEW_LENGTH, maxLength: MAX_REVIEW_LENGTH })
  @Transform(trim)
  @IsString({ message: 'La reseña tiene que ser texto.' })
  @Length(MIN_REVIEW_LENGTH, MAX_REVIEW_LENGTH, {
    message: `La reseña tiene que tener entre ${MIN_REVIEW_LENGTH} y ${MAX_REVIEW_LENGTH} caracteres.`,
  })
  text!: string;
}
