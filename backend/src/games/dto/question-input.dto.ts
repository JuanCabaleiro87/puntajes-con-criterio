import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsInt,
  IsString,
  Length,
  Max,
  Min,
} from 'class-validator';
import {
  OPTIONS_PER_QUESTION,
  QUESTION_OPTION_MAX_LENGTH,
  QUESTION_TEXT_MAX_LENGTH,
} from '../game-limits.js';
import { trim, trimEach } from './transforms.js';

/** Una pregunta con sus 4 opciones; `correctOption` es el índice de la correcta. */
export class QuestionInputDto {
  @ApiProperty({ example: '¿Cómo se llama el protagonista?', maxLength: QUESTION_TEXT_MAX_LENGTH })
  @Transform(trim)
  @IsString({ message: 'La pregunta tiene que ser texto.' })
  @Length(1, QUESTION_TEXT_MAX_LENGTH, {
    message: `La pregunta tiene que tener entre 1 y ${QUESTION_TEXT_MAX_LENGTH} caracteres.`,
  })
  text!: string;

  @ApiProperty({
    type: [String],
    minItems: OPTIONS_PER_QUESTION,
    maxItems: OPTIONS_PER_QUESTION,
    example: ['Crono', 'Marle', 'Lucca', 'Frog'],
  })
  @Transform(trimEach)
  @IsArray({ message: 'Las opciones tienen que ser una lista.' })
  @ArrayMinSize(OPTIONS_PER_QUESTION, {
    message: `Cada pregunta tiene exactamente ${OPTIONS_PER_QUESTION} opciones.`,
  })
  @ArrayMaxSize(OPTIONS_PER_QUESTION, {
    message: `Cada pregunta tiene exactamente ${OPTIONS_PER_QUESTION} opciones.`,
  })
  @IsString({ each: true, message: 'Cada opción tiene que ser texto.' })
  @Length(1, QUESTION_OPTION_MAX_LENGTH, {
    each: true,
    message: `Cada opción tiene que tener entre 1 y ${QUESTION_OPTION_MAX_LENGTH} caracteres.`,
  })
  @ArrayUnique((option: string) => option.toLowerCase(), {
    message: 'Las opciones de una pregunta no se pueden repetir.',
  })
  options!: string[];

  @ApiProperty({ minimum: 0, maximum: OPTIONS_PER_QUESTION - 1, example: 0 })
  @IsInt({ message: 'Indicá cuál es la opción correcta.' })
  @Min(0, { message: 'Indicá cuál es la opción correcta.' })
  @Max(OPTIONS_PER_QUESTION - 1, { message: 'Indicá cuál es la opción correcta.' })
  correctOption!: number;
}
