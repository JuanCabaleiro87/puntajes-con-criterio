import { Module } from '@nestjs/common';
import { AdminGamesController } from './admin-games.controller.js';
import { AdminQuestionsController } from './admin-questions.controller.js';
import { GameOptionsController } from './game-options.controller.js';
import { GameOptionsService } from './game-options.service.js';
import { GamesController } from './games.controller.js';
import { GamesService } from './games.service.js';
import { QuestionsService } from './questions.service.js';

@Module({
  controllers: [
    GamesController,
    GameOptionsController,
    AdminGamesController,
    AdminQuestionsController,
  ],
  providers: [GameOptionsService, GamesService, QuestionsService],
})
export class GamesModule {}
