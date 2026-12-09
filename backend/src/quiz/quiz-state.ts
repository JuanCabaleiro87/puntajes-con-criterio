import { cooldownEndsAt } from './quiz-rules.js';

export type QuizAttemptStatus = 'IN_PROGRESS' | 'PASSED' | 'FAILED' | 'DISCARDED';

/** Lo que hace falta saber de un intento para decidir el estado del quiz. */
export interface AttemptSnapshot {
  status: QuizAttemptStatus;
  currentPosition: number;
  finishedAt: Date | null;
  questions: {
    position: number;
    /** La versión de la pregunta cuando se sorteó. */
    questionVersion: number;
    /** La pregunta como está ahora, o null si la borraron. */
    question: { version: number } | null;
  }[];
}

export type QuizState<A extends AttemptSnapshot> =
  | { status: 'AVAILABLE'; changedAttempt?: A }
  | { status: 'IN_PROGRESS'; attempt: A }
  | { status: 'PASSED' }
  | { status: 'COOLDOWN'; retryAt: Date };

/** Si alguna pregunta del intento fue borrada o editada después del sorteo. */
function hasChangedQuestions(attempt: AttemptSnapshot): boolean {
  return attempt.questions.some(
    ({ question, questionVersion }) => question?.version !== questionVersion,
  );
}

/** El fallo más reciente, o undefined si nunca falló. */
function latestFailure(attempts: readonly AttemptSnapshot[]): Date | undefined {
  return attempts
    .filter((attempt) => attempt.status === 'FAILED' && attempt.finishedAt)
    .map((attempt) => attempt.finishedAt as Date)
    .reduce<Date | undefined>(
      (latest, date) => (!latest || date > latest ? date : latest),
      undefined,
    );
}

/**
 * El estado del quiz de un usuario en un juego, a partir de todos sus intentos.
 * En orden: aprobado (no vence), en curso (si sus preguntas no cambiaron), en cooldown, disponible.
 */
export function resolveQuizState<A extends AttemptSnapshot>(
  attempts: readonly A[],
  now: Date,
): QuizState<A> {
  if (attempts.some((attempt) => attempt.status === 'PASSED')) return { status: 'PASSED' };

  const inProgress = attempts.find((attempt) => attempt.status === 'IN_PROGRESS');
  if (inProgress && !hasChangedQuestions(inProgress)) {
    return { status: 'IN_PROGRESS', attempt: inProgress };
  }

  const failedAt = latestFailure(attempts);
  if (failedAt) {
    const retryAt = cooldownEndsAt(failedAt);
    if (retryAt > now) return { status: 'COOLDOWN', retryAt };
  }

  return inProgress ? { status: 'AVAILABLE', changedAttempt: inProgress } : { status: 'AVAILABLE' };
}
