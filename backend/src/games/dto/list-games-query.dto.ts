import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, Max, Min } from 'class-validator';

export const PAGE_SIZES = [10, 20, 50, 100] as const;
export type PageSize = (typeof PAGE_SIZES)[number];
export const DEFAULT_PAGE_SIZE: PageSize = 20;
/** Tope para que un número de página absurdo no llegue a la base. */
const MAX_PAGE = 1_000_000;

export class ListGamesQueryDto {
  @ApiPropertyOptional({ type: Number, minimum: 1, maximum: MAX_PAGE, default: 1 })
  @Type(() => Number)
  @IsInt({ message: 'La página tiene que ser un número entero.' })
  @Min(1, { message: 'La página arranca en 1.' })
  @Max(MAX_PAGE, { message: 'Esa página no existe.' })
  page = 1;

  @ApiPropertyOptional({ type: Number, enum: PAGE_SIZES, default: DEFAULT_PAGE_SIZE })
  @Type(() => Number)
  @IsIn(PAGE_SIZES, { message: `Se pueden pedir ${PAGE_SIZES.join(', ')} juegos por página.` })
  pageSize: PageSize = DEFAULT_PAGE_SIZE;
}
