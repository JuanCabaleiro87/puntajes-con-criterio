import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators.js';
import type { User } from '../generated/prisma/client.js';
import { MyReviewDto } from './dto/my-review.dto.js';
import { WriteReviewDto } from './dto/write-review.dto.js';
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

  @Post()
  @ApiCreatedResponse({ type: MyReviewDto, description: 'La reseña, pendiente de aprobación.' })
  @ApiBadRequestResponse({ description: 'El texto no tiene entre 10 y 1000 caracteres.' })
  @ApiUnauthorizedResponse({ description: 'Sin sesión.' })
  @ApiForbiddenResponse({ description: 'El usuario no calificó el juego.' })
  @ApiConflictResponse({ description: 'Ya tiene una reseña pendiente o aprobada.' })
  @ApiNotFoundResponse({ description: 'El juego no existe o fue dado de baja.' })
  write(
    @CurrentUser() user: User,
    @Param('gameId') gameId: string,
    @Body() input: WriteReviewDto,
  ): Promise<MyReviewDto> {
    return this.reviews.write(user.id, gameId, input);
  }
}
