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
import { MyRatingDto } from './dto/my-rating.dto.js';
import { RateGameDto } from './dto/rate-game.dto.js';
import { RatingsService } from './ratings.service.js';

/** La calificación del usuario de la sesión en un juego. Exige sesión y no distingue roles. */
@ApiTags('ratings')
@Controller('games/:gameId/rating')
export class RatingsController {
  constructor(private readonly ratings: RatingsService) {}

  @Get()
  @ApiOkResponse({
    type: MyRatingDto,
    description: 'Si el usuario ya calificó el juego y con qué.',
  })
  @ApiUnauthorizedResponse({ description: 'Sin sesión.' })
  @ApiNotFoundResponse({ description: 'El juego no existe o fue dado de baja.' })
  mine(@CurrentUser() user: User, @Param('gameId') gameId: string): Promise<MyRatingDto> {
    return this.ratings.mine(user.id, gameId);
  }

  @Post()
  @ApiCreatedResponse({ type: MyRatingDto, description: 'La calificación registrada.' })
  @ApiBadRequestResponse({ description: 'El puntaje no es un entero de 1 a 100.' })
  @ApiUnauthorizedResponse({ description: 'Sin sesión.' })
  @ApiForbiddenResponse({ description: 'El usuario no aprobó el quiz del juego.' })
  @ApiConflictResponse({ description: 'El usuario ya calificó el juego.' })
  @ApiNotFoundResponse({ description: 'El juego no existe o fue dado de baja.' })
  rate(
    @CurrentUser() user: User,
    @Param('gameId') gameId: string,
    @Body() input: RateGameDto,
  ): Promise<MyRatingDto> {
    return this.ratings.rate(user.id, gameId, input);
  }
}
