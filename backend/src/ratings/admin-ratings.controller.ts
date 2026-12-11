import { Controller, Get, Query } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiCookieAuth,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { CurrentUser, Roles } from '../auth/decorators.js';
import { Role, type User } from '../generated/prisma/client.js';
import { PageQueryDto } from '../pagination/page-query.dto.js';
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
}
