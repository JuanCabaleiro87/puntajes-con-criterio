import { Controller, Get, Param, Query } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Public } from '../auth/decorators.js';
import { GameDto, GamePageDto } from './dto/game.dto.js';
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

  @Get(':id')
  @ApiOkResponse({ type: GameDto, description: 'Datos públicos del juego, sin sus preguntas.' })
  @ApiNotFoundResponse({ description: 'El juego no existe o fue dado de baja.' })
  findOne(@Param('id') id: string): Promise<GameDto> {
    return this.games.findOne(id);
  }
}
