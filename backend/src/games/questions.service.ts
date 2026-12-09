import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { isUUID } from 'class-validator';
import { PrismaService } from '../prisma/prisma.service.js';
import type { QuestionInputDto } from './dto/question-input.dto.js';
import { QuestionDto } from './dto/question.dto.js';
import { MIN_QUESTIONS_PER_GAME } from './game-limits.js';

const GAME_NOT_FOUND = 'No existe ese juego.';
const QUESTION_NOT_FOUND = 'Ese juego no tiene esa pregunta.';

/** El banco de preguntas de cada juego, solo para administradores. */
@Injectable()
export class QuestionsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(gameId: string): Promise<QuestionDto[]> {
    await this.assertActiveGame(gameId);
    const questions = await this.prisma.question.findMany({
      where: { gameId },
      orderBy: { createdAt: 'asc' },
    });
    return questions.map((question) => QuestionDto.from(question));
  }

  async create(gameId: string, input: QuestionInputDto): Promise<QuestionDto> {
    await this.assertActiveGame(gameId);
    const question = await this.prisma.question.create({
      data: { gameId, ...this.columns(input) },
    });
    return QuestionDto.from(question);
  }

  async update(gameId: string, questionId: string, input: QuestionInputDto): Promise<QuestionDto> {
    await this.assertActiveGame(gameId);
    const [question] = isUUID(questionId)
      ? await this.prisma.question.updateManyAndReturn({
          where: { id: questionId, gameId },
          // La versión nueva descarta los quiz en curso que sortearon esta pregunta.
          data: { ...this.columns(input), version: { increment: 1 } },
        })
      : [];
    if (!question) throw new NotFoundException(QUESTION_NOT_FOUND);
    return QuestionDto.from(question);
  }

  /**
   * Borra una pregunta sin dejar al juego con menos de 3 (RN-03). La fila del juego queda
   * bloqueada durante la transacción, así dos borrados simultáneos no cuentan las mismas preguntas.
   */
  async remove(gameId: string, questionId: string): Promise<void> {
    if (!isUUID(gameId)) throw new NotFoundException(GAME_NOT_FOUND);
    await this.prisma.$transaction(async (tx) => {
      const locked = await tx.$queryRaw<{ id: string }[]>`
        SELECT id FROM games WHERE id = ${gameId}::uuid AND "deletedAt" IS NULL FOR UPDATE`;
      if (locked.length === 0) throw new NotFoundException(GAME_NOT_FOUND);

      const question = isUUID(questionId)
        ? await tx.question.findFirst({ where: { id: questionId, gameId }, select: { id: true } })
        : null;
      if (!question) throw new NotFoundException(QUESTION_NOT_FOUND);

      if ((await tx.question.count({ where: { gameId } })) <= MIN_QUESTIONS_PER_GAME) {
        throw new ConflictException(
          `Un juego necesita al menos ${MIN_QUESTIONS_PER_GAME} preguntas.`,
        );
      }
      await tx.question.delete({ where: { id: question.id } });
    });
  }

  private columns({ text, options, correctOption }: QuestionInputDto) {
    return { text, options, correctOption };
  }

  private async assertActiveGame(gameId: string): Promise<void> {
    const exists =
      isUUID(gameId) &&
      (await this.prisma.game.count({ where: { id: gameId, deletedAt: null } })) > 0;
    if (!exists) throw new NotFoundException(GAME_NOT_FOUND);
  }
}
