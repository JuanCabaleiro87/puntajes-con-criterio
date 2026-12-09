import { Controller, Get, Param } from '@nestjs/common';
import {
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators.js';
import type { User } from '../generated/prisma/client.js';
import { MyRatingDto } from './dto/my-rating.dto.js';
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
}
