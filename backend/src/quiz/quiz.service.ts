import { Injectable, NotFoundException } from '@nestjs/common';
import { isUUID } from 'class-validator';
import { Clock } from '../clock/clock.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { Random } from '../random/random.js';
import { QuizStateDto } from './dto/quiz-state.dto.js';
import { drawQuiz, QUIZ_LENGTH } from './quiz-rules.js';
import { type AttemptSnapshot, type QuizState, resolveQuizState } from './quiz-state.js';

const GAME_NOT_FOUND = 'No existe ese juego.';

/** Un intento con sus preguntas tal como están ahora (null si las borraron). */
interface LoadedAttempt extends AttemptSnapshot {
  id: string;
  questions: {
    position: number;
    questionVersion: number;
    optionOrder: number[];
    question: { version: number; text: string; options: string[]; correctOption: number } | null;
  }[];
}

/** El quiz previo a calificar (RN-04 a RN-08). Su estado vive solo en el backend. */
@Injectable()
export class QuizService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: Clock,
    private readonly random: Random,
  ) {}

  /** El estado del quiz del usuario en el juego, sin modificar nada. */
  async state(userId: string, gameId: string): Promise<QuizStateDto> {
    await this.assertActiveGame(gameId);
    const attempts = await this.attemptsOf(userId, gameId);
    return this.toDto(resolveQuizState(attempts, this.clock.now()));
  }

  /**
   * Empieza el quiz si está disponible: descarta sin penalidad un intento cuyas preguntas
   * cambiaron y sortea uno nuevo. En cualquier otro estado (en curso, aprobado o en cooldown)
   * solo lo informa, sin crear nada.
   */
  async start(userId: string, gameId: string): Promise<QuizStateDto> {
    await this.assertActiveGame(gameId);
    const now = this.clock.now();
    const state = resolveQuizState(await this.attemptsOf(userId, gameId), now);
    if (state.status !== 'AVAILABLE') return this.toDto(state);

    await this.prisma.$transaction(async (tx) => {
      if (state.changedAttempt) {
        await tx.quizAttempt.update({
          where: { id: state.changedAttempt.id },
          data: { status: 'DISCARDED', finishedAt: now },
        });
      }
      const bank = await tx.question.findMany({
        where: { gameId },
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        select: { id: true, version: true },
      });
      await tx.quizAttempt.create({
        data: {
          userId,
          gameId,
          status: 'IN_PROGRESS',
          currentPosition: 1,
          startedAt: now,
          questions: {
            create: drawQuiz(bank, this.random).map(({ item, optionOrder }, index) => ({
              position: index + 1,
              questionId: item.id,
              questionVersion: item.version,
              optionOrder,
            })),
          },
        },
      });
    });
    return this.state(userId, gameId);
  }

  private async attemptsOf(userId: string, gameId: string): Promise<LoadedAttempt[]> {
    return this.prisma.quizAttempt.findMany({
      where: { userId, gameId },
      include: {
        questions: {
          orderBy: { position: 'asc' },
          include: {
            question: {
              select: { version: true, text: true, options: true, correctOption: true },
            },
          },
        },
      },
    });
  }

  private toDto(state: QuizState<LoadedAttempt>): QuizStateDto {
    switch (state.status) {
      case 'IN_PROGRESS':
        return { status: state.status, question: this.currentQuestion(state.attempt) };
      case 'COOLDOWN':
        return { status: state.status, retryAt: state.retryAt.toISOString() };
      case 'AVAILABLE':
        return state.changedAttempt
          ? { status: state.status, questionsChanged: true }
          : { status: state.status };
      case 'PASSED':
        return { status: state.status };
    }
  }

  /** La pregunta actual con sus opciones en el orden del sorteo, sin la correcta. */
  private currentQuestion(attempt: LoadedAttempt) {
    const drawn = attempt.questions.find(({ position }) => position === attempt.currentPosition);
    if (!drawn?.question) throw new Error('El intento en curso no tiene su pregunta actual.');
    const { text, options } = drawn.question;
    return {
      position: drawn.position,
      total: QUIZ_LENGTH,
      text,
      options: drawn.optionOrder.map((index) => options[index]),
    };
  }

  private async assertActiveGame(gameId: string): Promise<void> {
    const exists =
      isUUID(gameId) &&
      (await this.prisma.game.count({ where: { id: gameId, deletedAt: null } })) > 0;
    if (!exists) throw new NotFoundException(GAME_NOT_FOUND);
  }
}
