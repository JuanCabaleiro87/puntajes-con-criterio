import { Controller, Get, Param } from '@nestjs/common';
import {
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators.js';
import type { User } from '../generated/prisma/client.js';
import { MyReviewDto } from './dto/my-review.dto.js';
import { ReviewsService } from './reviews.service.js';

/** La reseña del usuario de la sesión en un juego. Exige sesión y no distingue roles. */
@ApiTags('reseñas')
@Controller('games/:gameId/review')
export class ReviewsController {
  constructor(private readonly reviews: ReviewsService) {}

  @Get()
  @ApiOkResponse({ type: MyReviewDto, description: 'El estado de la última reseña propia.' })
  @ApiUnauthorizedResponse({ description: 'Sin sesión.' })
  @ApiNotFoundResponse({ description: 'El juego no existe o fue dado de baja.' })
  mine(@CurrentUser() user: User, @Param('gameId') gameId: string): Promise<MyReviewDto> {
    return this.reviews.mine(user.id, gameId);
  }
}
