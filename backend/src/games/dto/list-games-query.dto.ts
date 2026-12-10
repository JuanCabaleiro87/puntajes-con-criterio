import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn } from 'class-validator';
import { PageQueryDto } from '../../pagination/page-query.dto.js';

export const PAGE_SIZES = [10, 20, 50, 100] as const;
export type PageSize = (typeof PAGE_SIZES)[number];
export const DEFAULT_PAGE_SIZE: PageSize = 20;

export class ListGamesQueryDto extends PageQueryDto {
  @ApiPropertyOptional({ type: Number, enum: PAGE_SIZES, default: DEFAULT_PAGE_SIZE })
  @Type(() => Number)
  @IsIn(PAGE_SIZES, { message: `Se pueden pedir ${PAGE_SIZES.join(', ')} juegos por página.` })
  pageSize: PageSize = DEFAULT_PAGE_SIZE;
}
