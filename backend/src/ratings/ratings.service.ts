import { ConflictException, ForbiddenException, Injectable } from '@nestjs/common';
import { Clock } from '../clock/clock.js';
import { assertActiveGame } from '../games/active-game.js';
import { RatingStatus } from '../generated/prisma/client.js';
import { isUniqueViolation } from '../prisma/prisma-errors.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { QuizService } from '../quiz/quiz.service.js';
import { MyRatingDto } from './dto/my-rating.dto.js';
import type { RateGameDto } from './dto/rate-game.dto.js';
import { lockActiveGame, refreshGameAverage } from './game-average.js';

const ALREADY_RATED = 'Ya calificaste este juego, y la calificación no se puede cambiar.';
const QUIZ_NOT_PASSED = 'Primero demostrá que lo jugaste: aprobá el quiz de este juego.';

/** Las calificaciones de 1 a 100 (RN-09, RN-10). */
@Injectable()
export class RatingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: Clock,
    private readonly quiz: QuizService,
  ) {}

  /** La calificación del usuario en el juego, sin modificar nada. */
  async mine(userId: string, gameId: string): Promise<MyRatingDto> {
    await assertActiveGame(this.prisma, gameId);
    // Puede haber varias (las rechazadas quedan como historial): vale la última.
    const rating = await this.prisma.rating.findFirst({
      where: { userId, gameId },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      select: { status: true, score: true, createdAt: true, rejectionReason: true },
    });
    return MyRatingDto.from(rating);
  }

  /** Registra la calificación de quien aprobó el quiz. Por ahora se publica al momento. */
  async rate(userId: string, gameId: string, { score }: RateGameDto): Promise<MyRatingDto> {
    await assertActiveGame(this.prisma, gameId);
    if (!(await this.quiz.hasPassed(userId, gameId))) {
      throw new ForbiddenException(QUIZ_NOT_PASSED);
    }
    try {
      const rating = await this.prisma.$transaction(async (tx) => {
        await lockActiveGame(tx, gameId);
        const created = await tx.rating.create({
          data: {
            userId,
            gameId,
            score,
            status: RatingStatus.PUBLISHED,
            createdAt: this.clock.now(),
          },
        });
        await refreshGameAverage(tx, gameId);
        return created;
      });
      return MyRatingDto.from(rating);
    } catch (error) {
      // Una por usuario y juego (RN-10): el índice único frena también los envíos simultáneos.
      if (isUniqueViolation(error)) throw new ConflictException(ALREADY_RATED);
      throw error;
    }
  }
}
