import { Controller, Get } from '@nestjs/common';
import {
  ApiCookieAuth,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Roles } from '../auth/decorators.js';
import { Role } from '../generated/prisma/client.js';
import { GameOptionDto } from './dto/game-option.dto.js';
import { GameOptionsService } from './game-options.service.js';

@ApiTags('administración de juegos')
@ApiCookieAuth()
@ApiUnauthorizedResponse({ description: 'Sin sesión.' })
@ApiForbiddenResponse({ description: 'Solo para administradores.' })
@Roles(Role.ADMIN)
@Controller('admin')
export class GameOptionsController {
  constructor(private readonly options: GameOptionsService) {}

  @Get('genres')
  @ApiOkResponse({ type: [GameOptionDto], description: 'Géneros ordenados por nombre.' })
  genres(): Promise<GameOptionDto[]> {
    return this.options.genres();
  }

  @Get('platforms')
  @ApiOkResponse({ type: [GameOptionDto], description: 'Plataformas ordenadas por nombre.' })
  platforms(): Promise<GameOptionDto[]> {
    return this.options.platforms();
  }
}
