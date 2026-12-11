/** El puntaje es un entero de 1 a 100, ambos incluidos (RN-09). */
export const MIN_SCORE = 1;
export const MAX_SCORE = 100;

/** El anti review bombing (RN-13 a RN-15) se activa con 5 calificaciones publicadas. */
export const MIN_RATINGS_FOR_REVIEW = 5;
/** Una calificación que se aleja más que esto del promedio de las demás va a revisión. */
export const MAX_SCORE_DEVIATION = 20;

/** Las calificaciones publicadas de los demás: su promedio exacto y su cantidad. */
export interface OtherRatings {
  average: number | null;
  count: number;
}

/** Si el puntaje es atípico frente a las calificaciones publicadas de los demás. */
export function isAtypical(score: number, { average, count }: OtherRatings): boolean {
  if (count < MIN_RATINGS_FOR_REVIEW || average === null) return false;
  return Math.abs(score - average) > MAX_SCORE_DEVIATION;
}

/** La justificación de una calificación atípica tiene de 10 a 500 caracteres, sin los extremos. */
export const MIN_JUSTIFICATION_LENGTH = 10;
export const MAX_JUSTIFICATION_LENGTH = 500;

/** Calificaciones en revisión por página en la moderación. */
export const IN_REVIEW_PAGE_SIZE = 20;

/** El motivo del rechazo de una calificación atípica tiene de 10 a 500 caracteres. */
export const MIN_REJECTION_REASON_LENGTH = 10;
export const MAX_REJECTION_REASON_LENGTH = 500;
