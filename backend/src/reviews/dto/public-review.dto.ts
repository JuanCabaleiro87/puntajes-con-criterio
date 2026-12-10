import { ApiProperty } from '@nestjs/swagger';

/** Una reseña aprobada, tal como se muestra en el detalle del juego. */
export class PublicReviewDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'jugador' })
  username!: string;

  @ApiProperty({ description: 'El puntaje que el autor le dio al juego.', example: 85 })
  score!: number;

  @ApiProperty()
  text!: string;

  @ApiProperty({ format: 'date-time' })
  approvedAt!: string;
}

export class PublicReviewPageDto {
  @ApiProperty({ type: [PublicReviewDto] })
  items!: PublicReviewDto[];

  @ApiProperty({ description: 'Cantidad total de reseñas aprobadas del juego.' })
  total!: number;

  @ApiProperty({ example: 1 })
  page!: number;

  @ApiProperty({ example: 10 })
  pageSize!: number;
}
