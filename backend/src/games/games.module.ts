import { Module } from '@nestjs/common';
import { GameOptionsController } from './game-options.controller.js';
import { GameOptionsService } from './game-options.service.js';

@Module({
  controllers: [GameOptionsController],
  providers: [GameOptionsService],
})
export class GamesModule {}
