import { ApiProperty } from '@nestjs/swagger';

export class ReviewGameDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'Celeste' })
  name!: string;
}

/** Una reseña pendiente, con lo que el admin necesita para decidirla. */
export class PendingReviewDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ type: ReviewGameDto })
  game!: ReviewGameDto;

  @ApiProperty({ example: 'jugador' })
  username!: string;

  @ApiProperty({ description: 'El puntaje que el autor le dio al juego.', example: 85 })
  score!: number;

  @ApiProperty()
  text!: string;

  @ApiProperty({ format: 'date-time' })
  createdAt!: string;

  @ApiProperty({ description: 'Si la escribió el admin que pide el listado: no puede decidirla.' })
  mine!: boolean;
}

export class PendingReviewPageDto {
  @ApiProperty({ type: [PendingReviewDto] })
  items!: PendingReviewDto[];

  @ApiProperty({ description: 'Cantidad total de reseñas pendientes de juegos activos.' })
  total!: number;

  @ApiProperty({ example: 1 })
  page!: number;

  @ApiProperty({ example: 20 })
  pageSize!: number;
}
