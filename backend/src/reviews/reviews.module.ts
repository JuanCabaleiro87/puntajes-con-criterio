import { Module } from '@nestjs/common';
import { PublicReviewsController } from './public-reviews.controller.js';
import { ReviewsController } from './reviews.controller.js';
import { ReviewsService } from './reviews.service.js';

@Module({
  controllers: [ReviewsController, PublicReviewsController],
  providers: [ReviewsService],
})
export class ReviewsModule {}
