import { ApiProperty } from '@nestjs/swagger';
import { IsInt, Max, Min } from 'class-validator';
import { MAX_SCORE, MIN_SCORE } from '../rating-rules.js';

export class RateGameDto {
  @ApiProperty({ minimum: MIN_SCORE, maximum: MAX_SCORE, example: 85 })
  @IsInt()
  @Min(MIN_SCORE)
  @Max(MAX_SCORE)
  score!: number;
}
