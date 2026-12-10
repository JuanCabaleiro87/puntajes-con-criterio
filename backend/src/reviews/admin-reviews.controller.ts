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
import { RejectReviewDto, ReviewDecisionDto } from './dto/decide-review.dto.js';
import { PendingReviewPageDto } from './dto/pending-review.dto.js';
import { ReviewModerationService } from './review-moderation.service.js';

@ApiTags('moderación de reseñas')
@ApiCookieAuth()
@ApiUnauthorizedResponse({ description: 'Sin sesión.' })
@ApiForbiddenResponse({ description: 'Solo para administradores.' })
@Roles(Role.ADMIN)
@Controller('admin/reviews')
export class AdminReviewsController {
  constructor(private readonly moderation: ReviewModerationService) {}

  @Get('pending')
  @ApiOkResponse({ type: PendingReviewPageDto, description: 'De la más vieja a la más nueva.' })
  @ApiBadRequestResponse({ description: 'Página inválida.' })
  pending(
    @CurrentUser() admin: User,
    @Query() { page }: PageQueryDto,
  ): Promise<PendingReviewPageDto> {
    return this.moderation.pending(admin.id, page);
  }

  @Post(':id/approve')
  @HttpCode(200)
  @ApiOkResponse({ type: ReviewDecisionDto, description: 'La reseña queda publicada.' })
  @ApiForbiddenResponse({ description: 'Es una reseña propia, o no sos admin.' })
  @ApiNotFoundResponse({ description: 'No existe la reseña, o su juego se dio de baja.' })
  @ApiConflictResponse({ description: 'La reseña ya fue decidida.' })
  approve(@CurrentUser() admin: User, @Param('id') id: string): Promise<ReviewDecisionDto> {
    return this.moderation.approve(admin.id, id);
  }

  @Post(':id/reject')
  @HttpCode(200)
  @ApiOkResponse({ type: ReviewDecisionDto, description: 'El autor ve el motivo.' })
  @ApiBadRequestResponse({ description: 'Motivo inválido: de 10 a 500 caracteres.' })
  @ApiForbiddenResponse({ description: 'Es una reseña propia, o no sos admin.' })
  @ApiNotFoundResponse({ description: 'No existe la reseña, o su juego se dio de baja.' })
  @ApiConflictResponse({ description: 'La reseña ya fue decidida.' })
  reject(
    @CurrentUser() admin: User,
    @Param('id') id: string,
    @Body() input: RejectReviewDto,
  ): Promise<ReviewDecisionDto> {
    return this.moderation.reject(admin.id, id, input);
  }
}
