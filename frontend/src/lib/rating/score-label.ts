/** El puntaje es un entero de 1 a 100, ambos incluidos (RN-09). */
export const MIN_SCORE = 1;
export const MAX_SCORE = 100;

/** Cada tramo llega hasta su `upTo`, inclusive, y empieza donde termina el anterior. */
const SCORE_LABELS: readonly { upTo: number; label: string }[] = [
  { upTo: 30, label: 'Injugable' },
  { upTo: 50, label: 'Jugable' },
  { upTo: 65, label: 'Cumple' },
  { upTo: 80, label: 'Bastante bien' },
  { upTo: 90, label: '¡Juegazo!' },
  { upTo: 95, label: 'Memorable' },
  { upTo: MAX_SCORE, label: 'Revolucionó la industria' },
];

/** El texto que describe un puntaje de 1 a 100. */
export function scoreLabel(score: number): string {
  const band = SCORE_LABELS.find(({ upTo }) => score <= upTo);
  if (!band || score < MIN_SCORE) throw new RangeError(`Puntaje fuera de rango: ${score}`);
  return band.label;
}
