import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { InReviewRatingPageDto } from './dto/in-review-rating.dto.js';

/** La moderación de las calificaciones atípicas (RN-15, RN-16): solo la usan los administradores. */
@Injectable()
export class RatingModerationService {
  constructor(private readonly prisma: PrismaService) {}

  inReview(adminId: string, page: number): Promise<InReviewRatingPageDto> {
    throw new Error(`Sin implementar: ${adminId} ${page}`);
  }
}
