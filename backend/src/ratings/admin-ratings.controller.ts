import { Body, Controller, Get, HttpCode, Param, Post, Query } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCookieAuth,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { CurrentUser, Roles } from '../auth/decorators.js';
import { Role, type User } from '../generated/prisma/client.js';
import { PageQueryDto } from '../pagination/page-query.dto.js';
import { RatingDecisionDto, RejectRatingDto } from './dto/decide-rating.dto.js';
import { InReviewRatingPageDto } from './dto/in-review-rating.dto.js';
import { RatingModerationService } from './rating-moderation.service.js';

@ApiTags('moderación de calificaciones')
@ApiCookieAuth()
@ApiUnauthorizedResponse({ description: 'Sin sesión.' })
@ApiForbiddenResponse({ description: 'Solo para administradores.' })
@Roles(Role.ADMIN)
@Controller('admin/ratings')
export class AdminRatingsController {
  constructor(private readonly moderation: RatingModerationService) {}

  @Get('in-review')
  @ApiOkResponse({ type: InReviewRatingPageDto, description: 'De la más vieja a la más nueva.' })
  @ApiBadRequestResponse({ description: 'Página inválida.' })
  inReview(
    @CurrentUser() admin: User,
    @Query() { page }: PageQueryDto,
  ): Promise<InReviewRatingPageDto> {
    return this.moderation.inReview(admin.id, page);
  }

  @Post(':id/approve')
  @HttpCode(200)
  @ApiOkResponse({ type: RatingDecisionDto, description: 'La calificación entra al promedio.' })
  @ApiForbiddenResponse({ description: 'Es una calificación propia, o no sos admin.' })
  @ApiNotFoundResponse({ description: 'No existe la calificación, o su juego se dio de baja.' })
  @ApiConflictResponse({ description: 'La calificación ya fue decidida.' })
  approve(@CurrentUser() admin: User, @Param('id') id: string): Promise<RatingDecisionDto> {
    return this.moderation.approve(admin.id, id);
  }

  @Post(':id/reject')
  @HttpCode(200)
  @ApiOkResponse({ type: RatingDecisionDto, description: 'El autor ve el motivo.' })
  @ApiBadRequestResponse({ description: 'Motivo inválido: de 10 a 500 caracteres.' })
  @ApiForbiddenResponse({ description: 'Es una calificación propia, o no sos admin.' })
  @ApiNotFoundResponse({ description: 'No existe la calificación, o su juego se dio de baja.' })
  @ApiConflictResponse({ description: 'La calificación ya fue decidida.' })
  reject(
    @CurrentUser() admin: User,
    @Param('id') id: string,
    @Body() input: RejectRatingDto,
  ): Promise<RatingDecisionDto> {
    return this.moderation.reject(admin.id, id, input);
  }
}
