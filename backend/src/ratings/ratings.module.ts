import { Module } from '@nestjs/common';
import { QuizModule } from '../quiz/quiz.module.js';
import { AdminRatingsController } from './admin-ratings.controller.js';
import { RatingModerationService } from './rating-moderation.service.js';
import { RatingsController } from './ratings.controller.js';
import { RatingsService } from './ratings.service.js';

@Module({
  imports: [QuizModule],
  controllers: [RatingsController, AdminRatingsController],
  providers: [RatingsService, RatingModerationService],
})
export class RatingsModule {}
