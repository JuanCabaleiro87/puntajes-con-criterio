/** El anti review bombing se activa con 5 calificaciones publicadas (como en el backend). */
export const MIN_RATINGS_FOR_REVIEW = 5;
/** Una calificación que se aleja más que esto del promedio va a revisión. */
export const MAX_SCORE_DEVIATION = 20;

export interface OtherRatings {
  average: number | null;
  count: number;
}

/**
 * Si el puntaje es atípico frente al promedio público del juego. Es una copia de la regla del
 * backend, que es el que decide: acá solo sirve para pedir la justificación antes de enviar.
 */
export function isAtypical(score: number, { average, count }: OtherRatings): boolean {
  if (count < MIN_RATINGS_FOR_REVIEW || average === null) return false;
  return Math.abs(score - average) > MAX_SCORE_DEVIATION;
}

/** La justificación de un puntaje atípico tiene de 10 a 500 caracteres, sin los extremos. */
export const MIN_JUSTIFICATION_LENGTH = 10;
export const MAX_JUSTIFICATION_LENGTH = 500;
export const JUSTIFICATION_LENGTH_MESSAGE = `La justificación tiene que tener entre ${MIN_JUSTIFICATION_LENGTH} y ${MAX_JUSTIFICATION_LENGTH} caracteres.`;
