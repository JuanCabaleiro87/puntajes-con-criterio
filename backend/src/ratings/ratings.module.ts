import { Module } from '@nestjs/common';
import { QuizModule } from '../quiz/quiz.module.js';
import { RatingsController } from './ratings.controller.js';
import { RatingsService } from './ratings.service.js';

@Module({
  imports: [QuizModule],
  controllers: [RatingsController],
  providers: [RatingsService],
})
export class RatingsModule {}
