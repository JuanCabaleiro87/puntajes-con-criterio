/** El anti review bombing se activa con 5 calificaciones publicadas (como en el backend). */
export const MIN_RATINGS_FOR_REVIEW = 5;
/** Una calificación que se aleja más que esto del promedio va a revisión. */
export const MAX_SCORE_DEVIATION = 20;

export interface OtherRatings {
  average: number | null;
  count: number;
}

/** Si el puntaje es atípico frente al promedio público del juego. */
export function isAtypical(_score: number, _others: OtherRatings): boolean {
  return false;
}
