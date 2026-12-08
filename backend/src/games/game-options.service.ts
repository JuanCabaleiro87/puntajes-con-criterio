import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { GameOptionDto } from './dto/game-option.dto.js';

/** Los listados fijos de géneros y plataformas, cargados por el seed. */
@Injectable()
export class GameOptionsService {
  constructor(private readonly prisma: PrismaService) {}

  async genres(): Promise<GameOptionDto[]> {
    const genres = await this.prisma.genre.findMany({ orderBy: { name: 'asc' } });
    return genres.map((genre) => GameOptionDto.from(genre));
  }

  async platforms(): Promise<GameOptionDto[]> {
    const platforms = await this.prisma.platform.findMany({ orderBy: { name: 'asc' } });
    return platforms.map((platform) => GameOptionDto.from(platform));
  }
}
