import { Controller, Get, Param, Query } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Public } from '../auth/decorators.js';
import { PageQueryDto } from '../pagination/page-query.dto.js';
import { PublicReviewPageDto } from './dto/public-review.dto.js';
import { ReviewsService } from './reviews.service.js';

/** Las reseñas aprobadas de un juego: públicas, como el resto del catálogo. */
@ApiTags('reseñas')
@Public()
@Controller('games/:gameId/reviews')
export class PublicReviewsController {
  constructor(private readonly reviews: ReviewsService) {}

  @Get()
  @ApiOkResponse({
    type: PublicReviewPageDto,
    description: 'De la aprobada más recientemente a la más vieja.',
  })
  @ApiBadRequestResponse({ description: 'Página inválida.' })
  @ApiNotFoundResponse({ description: 'El juego no existe o fue dado de baja.' })
  list(
    @Param('gameId') gameId: string,
    @Query() { page }: PageQueryDto,
  ): Promise<PublicReviewPageDto> {
    return this.reviews.approved(gameId, page);
  }
}
