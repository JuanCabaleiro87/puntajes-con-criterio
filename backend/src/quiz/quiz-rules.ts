import type { Random } from '../random/random.js';

/** Cuántas preguntas tiene el quiz (RN-04). */
export const QUIZ_LENGTH = 3;

export interface DrawnQuestion<T> {
  item: T;
  /** optionOrder[i] es el índice original de la opción que se muestra en la posición i. */
  optionOrder: number[];
}

/** Sortea las preguntas del quiz y mezcla las opciones de cada una. */
export function drawQuiz<T>(_bank: readonly T[], _random: Pick<Random, 'int'>): DrawnQuestion<T>[] {
  throw new Error('Sin implementar');
}
