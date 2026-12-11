import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsInt, IsOptional, IsString, Length, Max, Min } from 'class-validator';
import { trim } from '../../games/dto/transforms.js';
import {
  MAX_JUSTIFICATION_LENGTH,
  MAX_SCORE,
  MIN_JUSTIFICATION_LENGTH,
  MIN_SCORE,
} from '../rating-rules.js';

export class RateGameDto {
  @ApiProperty({ minimum: MIN_SCORE, maximum: MAX_SCORE, example: 85 })
  @IsInt()
  @Min(MIN_SCORE)
  @Max(MAX_SCORE)
  score!: number;

  @ApiPropertyOptional({
    minLength: MIN_JUSTIFICATION_LENGTH,
    maxLength: MAX_JUSTIFICATION_LENGTH,
    description: 'Obligatoria si el puntaje es atípico (422 sin ella); si no, se ignora.',
  })
  @IsOptional()
  @Transform(trim)
  @IsString({ message: 'La justificación tiene que ser texto.' })
  @Length(MIN_JUSTIFICATION_LENGTH, MAX_JUSTIFICATION_LENGTH, {
    message: `La justificación tiene que tener entre ${MIN_JUSTIFICATION_LENGTH} y ${MAX_JUSTIFICATION_LENGTH} caracteres.`,
  })
  justification?: string;
}
