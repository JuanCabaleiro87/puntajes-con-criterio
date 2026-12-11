import { ApiProperty } from '@nestjs/swagger';

/** El juego de una calificación en revisión, con su promedio publicado actual. */
export class InReviewGameDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'Celeste' })
  name!: string;

  @ApiProperty({
    type: Number,
    nullable: true,
    description: 'Promedio exacto de las publicadas: la que está en revisión no cuenta.',
    example: 82.4,
  })
  averageScore!: number | null;

  @ApiProperty({ description: 'Cantidad de calificaciones publicadas.', example: 5 })
  ratingCount!: number;
}

/** Una calificación atípica en revisión, con lo que el admin necesita para decidirla. */
export class InReviewRatingDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ type: InReviewGameDto })
  game!: InReviewGameDto;

  @ApiProperty({ example: 'jugador' })
  username!: string;

  @ApiProperty({ example: 15 })
  score!: number;

  @ApiProperty({ description: 'Por qué el autor le dio ese puntaje.' })
  justification!: string;

  @ApiProperty({ format: 'date-time' })
  createdAt!: string;

  @ApiProperty({ description: 'Si es del admin que pide el listado: no puede decidirla.' })
  mine!: boolean;
}

export class InReviewRatingPageDto {
  @ApiProperty({ type: [InReviewRatingDto] })
  items!: InReviewRatingDto[];

  @ApiProperty({ description: 'Cantidad total en revisión de juegos activos.' })
  total!: number;

  @ApiProperty({ example: 1 })
  page!: number;

  @ApiProperty({ example: 20 })
  pageSize!: number;
}
