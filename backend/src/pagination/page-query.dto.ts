import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, Max, Min } from 'class-validator';

/** Tope para que un número de página absurdo no llegue a la base. */
export const MAX_PAGE = 1_000_000;

/** El número de página de un listado paginado, desde 1. */
export class PageQueryDto {
  @ApiPropertyOptional({ type: Number, minimum: 1, maximum: MAX_PAGE, default: 1 })
  @Type(() => Number)
  @IsInt({ message: 'La página tiene que ser un número entero.' })
  @Min(1, { message: 'La página arranca en 1.' })
  @Max(MAX_PAGE, { message: 'Esa página no existe.' })
  page = 1;
}
