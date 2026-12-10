import { Module } from '@nestjs/common';
import { AdminReviewsController } from './admin-reviews.controller.js';
import { PublicReviewsController } from './public-reviews.controller.js';
import { ReviewModerationService } from './review-moderation.service.js';
import { ReviewsController } from './reviews.controller.js';
import { ReviewsService } from './reviews.service.js';

@Module({
  controllers: [ReviewsController, PublicReviewsController, AdminReviewsController],
  providers: [ReviewsService, ReviewModerationService],
})
export class ReviewsModule {}
