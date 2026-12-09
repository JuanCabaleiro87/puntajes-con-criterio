import type { QuizQuestion, QuizState } from '@/lib/quiz/use-quiz';

/** Una pregunta del quiz en la posición pedida, con 4 opciones reconocibles. */
export function quizQuestion(
  position: number,
  overrides: Partial<QuizQuestion> = {},
): QuizQuestion {
  return {
    position,
    total: 3,
    text: `Pregunta número ${position}`,
    options: ['Opción A', 'Opción B', 'Opción C', 'Opción D'].map(
      (option) => `${option}${position}`,
    ),
    ...overrides,
  };
}

export const availableQuiz = (): QuizState => ({ status: 'AVAILABLE' });

export const quizChanged = (): QuizState => ({ status: 'AVAILABLE', questionsChanged: true });

export const quizInProgress = (position = 1): QuizState => ({
  status: 'IN_PROGRESS',
  question: quizQuestion(position),
});

export const passedQuiz = (): QuizState => ({ status: 'PASSED' });

export const RETRY_AT = '2026-06-08T22:30:00.000Z';

export const quizInCooldown = (retryAt = RETRY_AT): QuizState => ({ status: 'COOLDOWN', retryAt });
