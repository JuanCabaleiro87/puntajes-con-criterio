import type { PrismaService } from '../../src/prisma/prisma.service.js';
import { validQuestion } from './catalog.js';

export const quizPath = (gameId: string) => `/api/games/${gameId}/quiz`;
export const answersPath = (gameId: string) => `${quizPath(gameId)}/answers`;

/**
 * Con 5 preguntas, el azar [4, 0, 2] elige del banco las posiciones 4, 1 y 0. La primera muestra sus opciones
 * invertidas, la segunda en el orden original y la tercera como [3, 0, 2, 1].
 */
export const FIVE_QUESTION_DRAW = [4, 0, 2, 0, 1, 1, 3, 2, 1, 1, 2, 0];
export const FIVE_QUESTION_DRAW_PICKS = [4, 1, 0];
export const FIVE_QUESTION_DRAW_ORDERS = [
  [3, 2, 1, 0],
  [0, 1, 2, 3],
  [3, 0, 2, 1],
];

/** Suma preguntas a un juego hasta que tenga `total`. */
export async function fillQuestionBank(prisma: PrismaService, gameId: string, total: number) {
  const current = await prisma.question.count({ where: { gameId } });
  for (let i = current; i < total; i++) {
    await prisma.question.create({ data: { gameId, ...validQuestion() } });
  }
}

/** El banco en el mismo orden en que lo recibe el sorteo. */
export function questionBank(prisma: PrismaService, gameId: string) {
  return prisma.question.findMany({
    where: { gameId },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
  });
}

/** La posición (0 a 3) en la que se muestra la opción correcta de una pregunta sorteada. */
export function shownCorrectPosition(optionOrder: number[], correctOption: number): number {
  return optionOrder.indexOf(correctOption);
}

/** La posición en la que se muestra la opción correcta de la pregunta `position` del quiz en curso. */
export async function correctAnswerAt(prisma: PrismaService, attemptId: string, position: number) {
  const drawn = await prisma.quizAttemptQuestion.findUniqueOrThrow({
    where: { attemptId_position: { attemptId, position } },
    include: { question: true },
  });
  if (!drawn.question) throw new Error('La pregunta sorteada fue borrada.');
  return shownCorrectPosition(drawn.optionOrder, drawn.question.correctOption);
}

/** Una posición que muestra una opción incorrecta. */
export async function wrongAnswerAt(prisma: PrismaService, attemptId: string, position: number) {
  return ((await correctAnswerAt(prisma, attemptId, position)) + 1) % 4;
}
