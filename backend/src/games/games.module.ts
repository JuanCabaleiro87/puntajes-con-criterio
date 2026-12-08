import { Module } from '@nestjs/common';
import { AdminGamesController } from './admin-games.controller.js';
import { GameOptionsController } from './game-options.controller.js';
import { GamesController } from './games.controller.js';
import { GameOptionsService } from './game-options.service.js';
import { GamesService } from './games.service.js';

@Module({
  controllers: [GamesController, GameOptionsController, AdminGamesController],
  providers: [GameOptionsService, GamesService],
})
export class GamesModule {}
