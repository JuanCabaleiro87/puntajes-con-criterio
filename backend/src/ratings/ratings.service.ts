import { Injectable } from '@nestjs/common';
import { assertActiveGame } from '../games/active-game.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { MyRatingDto } from './dto/my-rating.dto.js';

/** Las calificaciones de 1 a 100 (RN-09, RN-10). */
@Injectable()
export class RatingsService {
  constructor(private readonly prisma: PrismaService) {}

  /** La calificación del usuario en el juego, sin modificar nada. */
  async mine(userId: string, gameId: string): Promise<MyRatingDto> {
    await assertActiveGame(this.prisma, gameId);
    const rating = await this.prisma.rating.findUnique({
      where: { userId_gameId: { userId, gameId } },
      select: { score: true, createdAt: true },
    });
    return MyRatingDto.from(rating);
  }
}
