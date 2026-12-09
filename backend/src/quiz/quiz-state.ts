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

/** El estado del quiz de un usuario en un juego, a partir de todos sus intentos. */
export function resolveQuizState<A extends AttemptSnapshot>(
  _attempts: readonly A[],
  _now: Date,
): QuizState<A> {
  throw new Error('Sin implementar');
}
