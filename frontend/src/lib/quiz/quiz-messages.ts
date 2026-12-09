import { formatRetryAt } from './format-retry-at';

/** El mensaje del cooldown. Si la fecha no llegara, cae en "una semana" antes que en una fecha inválida. */
export function cooldownMessage(retryAt: string | undefined): string {
  const when = retryAt ? `el ${formatRetryAt(retryAt)}` : 'en una semana';
  return `Andá a terminar el juego y volvé ${when}.`;
}

export const QUESTIONS_CHANGED_MESSAGE =
  'El juego fue editado mientras respondías el quiz: vas a tener que reiniciarlo, pero como ya lo jugaste no va a ser un problema, ¿no?';

export const PASSED_MESSAGE = 'Quiz aprobado: ya podés calificar el juego.';
