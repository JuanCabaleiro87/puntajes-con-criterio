import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { isUUID } from 'class-validator';
import { Clock } from '../clock/clock.js';
import { isRecordNotFound, isUniqueViolation } from '../prisma/prisma-errors.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateGameDto, GameDataDto } from './dto/game-input.dto.js';
import { GameDto, type GamePageDto, GameSummaryDto } from './dto/game.dto.js';
import type { ListGamesQueryDto } from './dto/list-games-query.dto.js';
import { normalizeGameName } from './game-limits.js';
import { isValidReleaseYear } from './release-year.js';

const WITH_OPTIONS = { genres: true, platforms: true } as const;
const ACTIVE = { deletedAt: null };
const GAME_NOT_FOUND = 'No existe ese juego.';

@Injectable()
export class GamesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: Clock,
  ) {}

  /**
   * Juegos activos ordenados por promedio exacto, de mayor a menor, con los que no tienen
   * calificaciones al final. A igual promedio, por nombre (sin distinguir mayúsculas) y por año.
   */
  async list({ page, pageSize }: ListGamesQueryDto): Promise<GamePageDto> {
    const [games, total] = await this.prisma.$transaction([
      this.prisma.game.findMany({
        where: ACTIVE,
        orderBy: [
          { averageScore: { sort: 'desc', nulls: 'last' } },
          { normalizedName: 'asc' },
          { year: 'asc' },
        ],
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: WITH_OPTIONS,
      }),
      this.prisma.game.count({ where: ACTIVE }),
    ]);
    return { items: games.map((game) => GameSummaryDto.from(game)), total, page, pageSize };
  }

  async findOne(id: string): Promise<GameDto> {
    return GameDto.from(await this.findActive(id));
  }

  async create(input: CreateGameDto): Promise<GameDto> {
    await this.assertValidGameData(input);
    const game = await this.withUniqueName(() =>
      this.prisma.game.create({
        data: {
          ...this.gameColumns(input),
          genres: { connect: input.genreIds.map((id) => ({ id })) },
          platforms: { connect: input.platformIds.map((id) => ({ id })) },
          questions: {
            create: input.questions.map(({ text, options, correctOption }) => ({
              text,
              options,
              correctOption,
            })),
          },
        },
        include: WITH_OPTIONS,
      }),
    );
    return GameDto.from(game);
  }

  /**
   * Traduce los errores de una escritura: el choque con el índice único parcial (nombre y año
   * entre los activos) es un 409, y un juego que dejó de existir, un 404.
   */
  private async withUniqueName<T>(write: () => Promise<T>): Promise<T> {
    try {
      return await write();
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException('Ya existe un juego con ese nombre y año.');
      }
      if (isRecordNotFound(error)) throw new NotFoundException(GAME_NOT_FOUND);
      throw error;
    }
  }

  async update(id: string, input: GameDataDto): Promise<GameDto> {
    await this.findActive(id);
    await this.assertValidGameData(input);
    const game = await this.withUniqueName(() =>
      this.prisma.game.update({
        // Repetir la condición de activo cubre una baja que llegue entre la búsqueda y el update.
        where: { id, ...ACTIVE },
        data: {
          ...this.gameColumns(input),
          genres: { set: input.genreIds.map((genreId) => ({ id: genreId })) },
          platforms: { set: input.platformIds.map((platformId) => ({ id: platformId })) },
        },
        include: WITH_OPTIONS,
      }),
    );
    return GameDto.from(game);
  }

  /** Baja lógica: el juego queda en la base con la fecha de baja y desaparece de los listados. */
  async remove(id: string): Promise<void> {
    const { count } = isUUID(id)
      ? await this.prisma.game.updateMany({
          where: { id, ...ACTIVE },
          data: { deletedAt: this.clock.now() },
        })
      : { count: 0 };
    if (count === 0) throw new NotFoundException(GAME_NOT_FOUND);
  }

  /** Un juego activo, o 404. Un id que no es uuid es, para quien pregunta, un juego que no existe. */
  private async findActive(id: string) {
    const game = isUUID(id)
      ? await this.prisma.game.findFirst({ where: { id, ...ACTIVE }, include: WITH_OPTIONS })
      : null;
    if (!game) throw new NotFoundException(GAME_NOT_FOUND);
    return game;
  }

  private gameColumns({ name, year, description, imageUrl }: GameDataDto) {
    return { name, normalizedName: normalizeGameName(name), year, description, imageUrl };
  }

  /** Lo que class-validator no puede ver solo: el año contra el reloj y que existan los ids. */
  private async assertValidGameData(input: GameDataDto): Promise<void> {
    const errors: string[] = [];
    if (!isValidReleaseYear(input.year, this.clock.now())) {
      errors.push('El año no puede ser posterior al año actual.');
    }
    const [genres, platforms] = await Promise.all([
      this.prisma.genre.count({ where: { id: { in: input.genreIds } } }),
      this.prisma.platform.count({ where: { id: { in: input.platformIds } } }),
    ]);
    if (genres !== input.genreIds.length) errors.push('Algún género no existe.');
    if (platforms !== input.platformIds.length) errors.push('Alguna plataforma no existe.');
    if (errors.length > 0) throw new BadRequestException(errors);
  }
}
