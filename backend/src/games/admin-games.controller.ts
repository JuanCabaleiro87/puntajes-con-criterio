import { Body, Controller, Delete, HttpCode, HttpStatus, Param, Post, Put } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Roles } from '../auth/decorators.js';
import { Role } from '../generated/prisma/client.js';
import { CreateGameDto, GameDataDto } from './dto/game-input.dto.js';
import { GameDto } from './dto/game.dto.js';
import { GamesService } from './games.service.js';

@ApiTags('administración de juegos')
@ApiCookieAuth()
@ApiUnauthorizedResponse({ description: 'Sin sesión.' })
@ApiForbiddenResponse({ description: 'Solo para administradores.' })
@Roles(Role.ADMIN)
@Controller('admin/games')
export class AdminGamesController {
  constructor(private readonly games: GamesService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiCreatedResponse({ type: GameDto, description: 'Juego creado con sus preguntas.' })
  @ApiBadRequestResponse({ description: 'Datos inválidos.' })
  @ApiConflictResponse({ description: 'Ya existe un juego activo con ese nombre y año.' })
  create(@Body() body: CreateGameDto): Promise<GameDto> {
    return this.games.create(body);
  }

  @Put(':id')
  @ApiOkResponse({ type: GameDto, description: 'Juego editado. Las preguntas no cambian.' })
  @ApiBadRequestResponse({ description: 'Datos inválidos.' })
  @ApiNotFoundResponse({ description: 'El juego no existe o fue dado de baja.' })
  @ApiConflictResponse({ description: 'Ya existe un juego activo con ese nombre y año.' })
  update(@Param('id') id: string, @Body() body: GameDataDto): Promise<GameDto> {
    return this.games.update(id, body);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse({ description: 'Juego dado de baja; se conserva en la base.' })
  @ApiNotFoundResponse({ description: 'El juego no existe o ya fue dado de baja.' })
  remove(@Param('id') id: string): Promise<void> {
    return this.games.remove(id);
  }
}
