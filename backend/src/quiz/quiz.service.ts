import { ConflictException, Injectable } from '@nestjs/common';
import { Clock } from '../clock/clock.js';
import { assertActiveGame } from '../games/active-game.js';
import type { Prisma } from '../generated/prisma/client.js';
import { isUniqueViolation } from '../prisma/prisma-errors.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { Random } from '../random/random.js';
import type { AnswerQuizDto } from './dto/answer-quiz.dto.js';
import { QuizStateDto } from './dto/quiz-state.dto.js';
import { drawQuiz, isCorrect, QUIZ_LENGTH } from './quiz-rules.js';
import { type AttemptSnapshot, type QuizState, resolveQuizState } from './quiz-state.js';

const NO_QUIZ_IN_PROGRESS = 'No tenés un quiz en curso en este juego.';
const NOT_CURRENT_QUESTION = 'Esa no es la pregunta que te toca responder.';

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
    await assertActiveGame(this.prisma, gameId);
    const attempts = await this.attemptsOf(userId, gameId);
    return this.toDto(resolveQuizState(attempts, this.clock.now()));
  }

  /** Si el usuario aprobó alguna vez el quiz del juego: un aprobado no vence ni cambia. */
  async hasPassed(userId: string, gameId: string): Promise<boolean> {
    const passed = await this.prisma.quizAttempt.count({
      where: { userId, gameId, status: 'PASSED' },
    });
    return passed > 0;
  }

  /**
   * Empieza el quiz si está disponible: descarta sin penalidad un intento cuyas preguntas
   * cambiaron y sortea uno nuevo. En cualquier otro estado (en curso, aprobado o en cooldown)
   * solo lo informa, sin crear nada.
   */
  async start(userId: string, gameId: string): Promise<QuizStateDto> {
    await assertActiveGame(this.prisma, gameId);
    const now = this.clock.now();
    const state = resolveQuizState(await this.attemptsOf(userId, gameId), now);
    if (state.status !== 'AVAILABLE') return this.toDto(state);

    try {
      await this.createAttempt(userId, gameId, state.changedAttempt?.id, now);
    } catch (error) {
      // Otro pedido simultáneo ya empezó el quiz: el índice único dejó pasar solo uno.
      if (!isUniqueViolation(error)) throw error;
    }
    return this.state(userId, gameId);
  }

  /** Sortea y guarda un intento nuevo, descartando antes el que tenía preguntas cambiadas. */
  private async createAttempt(
    userId: string,
    gameId: string,
    changedAttemptId: string | undefined,
    now: Date,
  ): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      if (changedAttemptId) await this.discard(tx, changedAttemptId, now);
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
  }

  /** Valida la respuesta a la pregunta actual y avanza el quiz. */
  async answer(userId: string, gameId: string, input: AnswerQuizDto): Promise<QuizStateDto> {
    await assertActiveGame(this.prisma, gameId);
    const now = this.clock.now();
    const state = resolveQuizState(await this.attemptsOf(userId, gameId), now);
    if (state.status === 'AVAILABLE' && state.changedAttempt) {
      // Cambiaron sus preguntas: se descarta sin penalidad y la respuesta no cuenta.
      await this.discard(this.prisma, state.changedAttempt.id, now);
      return { status: 'AVAILABLE', questionsChanged: true };
    }
    if (state.status !== 'IN_PROGRESS') throw new ConflictException(NO_QUIZ_IN_PROGRESS);

    const { attempt } = state;
    if (input.position !== attempt.currentPosition) {
      throw new ConflictException(NOT_CURRENT_QUESTION);
    }
    const drawn = this.drawnAt(attempt, input.position);
    const correct = isCorrect(drawn.optionOrder, input.option, drawn.question.correctOption);

    // La condición sobre la posición hace que, de dos envíos simultáneos, solo uno cuente.
    const { count } = await this.prisma.quizAttempt.updateMany({
      where: { id: attempt.id, status: 'IN_PROGRESS', currentPosition: input.position },
      data: this.afterAnswer(correct, input.position, now),
    });
    if (count === 0) throw new ConflictException(NOT_CURRENT_QUESTION);
    return this.state(userId, gameId);
  }

  /** Descarta sin penalidad un intento en curso cuyas preguntas cambiaron. */
  private async discard(
    client: Pick<Prisma.TransactionClient, 'quizAttempt'>,
    attemptId: string,
    now: Date,
  ): Promise<void> {
    await client.quizAttempt.updateMany({
      where: { id: attemptId, status: 'IN_PROGRESS' },
      data: { status: 'DISCARDED', finishedAt: now },
    });
  }

  /** Cómo queda el intento después de una respuesta. */
  private afterAnswer(
    correct: boolean,
    position: number,
    now: Date,
  ): Prisma.QuizAttemptUpdateManyMutationInput {
    // Un error da el quiz por fallado de inmediato (RN-07); el cooldown sale de finishedAt.
    if (!correct) return { status: 'FAILED', finishedAt: now };
    if (position === QUIZ_LENGTH) return { status: 'PASSED', finishedAt: now };
    return { currentPosition: position + 1 };
  }

  /** La pregunta sorteada en esa posición, que tiene que seguir existiendo. */
  private drawnAt(attempt: LoadedAttempt, position: number) {
    const drawn = attempt.questions.find((question) => question.position === position);
    if (!drawn?.question) throw new Error('El intento en curso no tiene esa pregunta.');
    return { ...drawn, question: drawn.question };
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
    const drawn = this.drawnAt(attempt, attempt.currentPosition);
    const { text, options } = drawn.question;
    return {
      position: drawn.position,
      total: QUIZ_LENGTH,
      text,
      options: drawn.optionOrder.map((index) => options[index]),
    };
  }
}
