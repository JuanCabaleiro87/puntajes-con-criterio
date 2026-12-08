import { Controller, Get, Query } from '@nestjs/common';
import { ApiBadRequestResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { Public } from '../auth/decorators.js';
import { GamePageDto } from './dto/game.dto.js';
import { ListGamesQueryDto } from './dto/list-games-query.dto.js';
import { GamesService } from './games.service.js';

@ApiTags('catálogo')
@Public()
@Controller('games')
export class GamesController {
  constructor(private readonly games: GamesService) {}

  @Get()
  @ApiOkResponse({ type: GamePageDto, description: 'Juegos activos, ordenados por nombre.' })
  @ApiBadRequestResponse({ description: 'Página o tamaño de página inválidos.' })
  list(@Query() query: ListGamesQueryDto): Promise<GamePageDto> {
    return this.games.list(query);
  }
}
