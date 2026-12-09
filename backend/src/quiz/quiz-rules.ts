import type { Random } from '../random/random.js';

/** Cuántas preguntas tiene el quiz (RN-04). */
export const QUIZ_LENGTH = 3;

/** Cuántas opciones tiene cada pregunta (RN-03). */
const OPTIONS_PER_QUESTION = 4;

export interface DrawnQuestion<T> {
  item: T;
  /** optionOrder[i] es el índice original de la opción que se muestra en la posición i. */
  optionOrder: number[];
}

/** Intercambia dos posiciones de un array en el lugar. */
function swap<T>(values: T[], i: number, j: number): void {
  [values[i], values[j]] = [values[j], values[i]];
}

/** Una permutación al azar de las opciones (Fisher-Yates). */
function shuffledOptionOrder(random: Pick<Random, 'int'>): number[] {
  const order = Array.from({ length: OPTIONS_PER_QUESTION }, (_, index) => index);
  for (let i = order.length - 1; i > 0; i--) swap(order, i, random.int(i + 1));
  return order;
}

/**
 * Sortea las preguntas del quiz entre todas las del banco y mezcla las opciones de cada una.
 * Elige con un Fisher-Yates parcial, así ninguna pregunta sale dos veces.
 */
export function drawQuiz<T>(bank: readonly T[], random: Pick<Random, 'int'>): DrawnQuestion<T>[] {
  if (bank.length < QUIZ_LENGTH) {
    throw new Error(`El quiz necesita al menos ${QUIZ_LENGTH} preguntas en el banco.`);
  }
  const pool = [...bank];
  for (let i = 0; i < QUIZ_LENGTH; i++) swap(pool, i, i + random.int(pool.length - i));
  return pool
    .slice(0, QUIZ_LENGTH)
    .map((item) => ({ item, optionOrder: shuffledOptionOrder(random) }));
}

/** Si la posición que eligió el usuario muestra la opción correcta. */
export function isCorrect(
  _optionOrder: readonly number[],
  _chosen: number,
  _correctOption: number,
): boolean {
  throw new Error('Sin implementar');
}

/** Desde cuándo puede reintentar quien falló el quiz en `failedAt` (RN-08). */
export function cooldownEndsAt(_failedAt: Date): Date {
  throw new Error('Sin implementar');
}
