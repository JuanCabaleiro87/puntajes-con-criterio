import { ApiProperty } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsInt,
  IsString,
  IsUrl,
  Length,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import {
  GAME_DESCRIPTION_MAX_LENGTH,
  GAME_IMAGE_URL_MAX_LENGTH,
  GAME_NAME_MAX_LENGTH,
  MIN_QUESTIONS_PER_GAME,
} from '../game-limits.js';
import { MIN_RELEASE_YEAR } from '../release-year.js';
import { QuestionInputDto } from './question-input.dto.js';
import { trim } from './transforms.js';

/**
 * Datos editables de un juego. El tope del año (el año actual) lo valida el servicio con el reloj,
 * porque depende de la fecha.
 */
export class GameDataDto {
  @ApiProperty({ example: 'Chrono Trigger', maxLength: GAME_NAME_MAX_LENGTH })
  @Transform(trim)
  @IsString({ message: 'El nombre tiene que ser texto.' })
  @Length(1, GAME_NAME_MAX_LENGTH, {
    message: `El nombre tiene que tener entre 1 y ${GAME_NAME_MAX_LENGTH} caracteres.`,
  })
  name!: string;

  @ApiProperty({ example: 1995, minimum: MIN_RELEASE_YEAR })
  @IsInt({ message: 'El año tiene que ser un número entero.' })
  @Min(MIN_RELEASE_YEAR, { message: `El año no puede ser anterior a ${MIN_RELEASE_YEAR}.` })
  year!: number;

  @ApiProperty({ maxLength: GAME_DESCRIPTION_MAX_LENGTH })
  @Transform(trim)
  @IsString({ message: 'La descripción tiene que ser texto.' })
  @Length(1, GAME_DESCRIPTION_MAX_LENGTH, {
    message: `La descripción tiene que tener entre 1 y ${GAME_DESCRIPTION_MAX_LENGTH} caracteres.`,
  })
  description!: string;

  @ApiProperty({ example: 'https://example.com/chrono-trigger.jpg', format: 'uri' })
  @Transform(trim)
  @IsUrl(
    { protocols: ['http', 'https'], require_protocol: true },
    { message: 'La imagen tiene que ser una URL http o https.' },
  )
  @MaxLength(GAME_IMAGE_URL_MAX_LENGTH, {
    message: `La URL de la imagen no puede superar los ${GAME_IMAGE_URL_MAX_LENGTH} caracteres.`,
  })
  imageUrl!: string;

  @ApiProperty({ type: [Number], minItems: 1, example: [1] })
  @IsArray({ message: 'Los géneros tienen que ser una lista.' })
  @ArrayMinSize(1, { message: 'Elegí al menos un género.' })
  @IsInt({ each: true, message: 'Los géneros se indican por su id.' })
  @ArrayUnique({ message: 'No repitas géneros.' })
  genreIds!: number[];

  @ApiProperty({ type: [Number], minItems: 1, example: [1] })
  @IsArray({ message: 'Las plataformas tienen que ser una lista.' })
  @ArrayMinSize(1, { message: 'Elegí al menos una plataforma.' })
  @IsInt({ each: true, message: 'Las plataformas se indican por su id.' })
  @ArrayUnique({ message: 'No repitas plataformas.' })
  platformIds!: number[];
}

/** Alta de un juego: sus datos más al menos 3 preguntas (RN-03). */
export class CreateGameDto extends GameDataDto {
  @ApiProperty({ type: [QuestionInputDto], minItems: MIN_QUESTIONS_PER_GAME })
  @IsArray({ message: 'Las preguntas tienen que ser una lista.' })
  @ArrayMinSize(MIN_QUESTIONS_PER_GAME, {
    message: `Cargá al menos ${MIN_QUESTIONS_PER_GAME} preguntas.`,
  })
  @ValidateNested({ each: true })
  @Type(() => QuestionInputDto)
  questions!: QuestionInputDto[];
}
