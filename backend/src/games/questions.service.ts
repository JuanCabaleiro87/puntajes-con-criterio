import { Injectable, NotFoundException } from '@nestjs/common';
import { isUUID } from 'class-validator';
import { PrismaService } from '../prisma/prisma.service.js';
import type { QuestionInputDto } from './dto/question-input.dto.js';
import { QuestionDto } from './dto/question.dto.js';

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
          data: this.columns(input),
        })
      : [];
    if (!question) throw new NotFoundException(QUESTION_NOT_FOUND);
    return QuestionDto.from(question);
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
