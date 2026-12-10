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
}
