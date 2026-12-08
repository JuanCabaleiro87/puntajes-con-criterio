import { ApiProperty } from '@nestjs/swagger';
import type { Game, Genre, Platform } from '../../generated/prisma/client.js';
import { GameOptionDto } from './game-option.dto.js';

export type GameWithOptions = Game & { genres: Genre[]; platforms: Platform[] };

/** Lo que la API muestra de un juego. Se arma campo por campo: nunca incluye las preguntas. */
export class GameDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'Chrono Trigger' })
  name!: string;

  @ApiProperty({ example: 1995 })
  year!: number;

  @ApiProperty()
  description!: string;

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

  static from(game: GameWithOptions): GameDto {
    const byName = (a: GameOptionDto, b: GameOptionDto) => a.name.localeCompare(b.name, 'es');
    return {
      id: game.id,
      name: game.name,
      year: game.year,
      description: game.description,
      imageUrl: game.imageUrl,
      genres: game.genres.map((genre) => GameOptionDto.from(genre)).sort(byName),
      platforms: game.platforms.map((platform) => GameOptionDto.from(platform)).sort(byName),
      // Las calificaciones llegan en el cambio 5.
      averageScore: null,
    };
  }
}
