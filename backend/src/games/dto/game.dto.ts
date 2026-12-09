import { ApiProperty } from '@nestjs/swagger';
import type { Game, Genre, Platform } from '../../generated/prisma/client.js';
import { GameOptionDto } from './game-option.dto.js';

export type GameWithOptions = Game & { genres: Genre[]; platforms: Platform[] };

const byName = (a: GameOptionDto, b: GameOptionDto) => a.name.localeCompare(b.name, 'es');

/**
 * Lo que el listado muestra de un juego. Las respuestas se arman campo por campo: nunca
 * incluyen las preguntas, aunque la consulta las traiga.
 */
export class GameSummaryDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'Chrono Trigger' })
  name!: string;

  @ApiProperty({ example: 1995 })
  year!: number;

  @ApiProperty({ format: 'uri' })
  imageUrl!: string;

  @ApiProperty({ type: [GameOptionDto] })
  genres!: GameOptionDto[];

  @ApiProperty({ type: [GameOptionDto] })
  platforms!: GameOptionDto[];

  @ApiProperty({
    type: Number,
    nullable: true,
    description: 'Promedio de las calificaciones publicadas; null si todavía no hay.',
  })
  averageScore!: number | null;

  @ApiProperty({ description: 'Cantidad de calificaciones publicadas.', example: 12 })
  ratingCount!: number;

  static from(game: GameWithOptions): GameSummaryDto {
    return {
      id: game.id,
      name: game.name,
      year: game.year,
      imageUrl: game.imageUrl,
      genres: game.genres.map((genre) => GameOptionDto.from(genre)).sort(byName),
      platforms: game.platforms.map((platform) => GameOptionDto.from(platform)).sort(byName),
      averageScore: game.averageScore,
      ratingCount: game.ratingCount,
    };
  }
}

/** El detalle de un juego: lo del listado más la descripción. */
export class GameDto extends GameSummaryDto {
  @ApiProperty()
  description!: string;

  static from(game: GameWithOptions): GameDto {
    return { ...GameSummaryDto.from(game), description: game.description };
  }
}

export class GamePageDto {
  @ApiProperty({ type: [GameSummaryDto] })
  items!: GameSummaryDto[];

  @ApiProperty({ description: 'Cantidad total de juegos activos.' })
  total!: number;

  @ApiProperty({ example: 1 })
  page!: number;

  @ApiProperty({ example: 20 })
  pageSize!: number;
}
