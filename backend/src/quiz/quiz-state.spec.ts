import { type AttemptSnapshot, resolveQuizState } from './quiz-state.js';

const NOW = new Date('2026-06-15T12:00:00.000Z');
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const ago = (ms: number) => new Date(NOW.getTime() - ms);

/** Las 3 preguntas de un intento, todas en la misma versión que cuando se sortearon. */
const intactQuestions = () =>
  [1, 2, 3].map((position) => ({ position, questionVersion: 1, question: { version: 1 } }));

function attempt(overrides: Partial<AttemptSnapshot>): AttemptSnapshot {
  return {
    status: 'IN_PROGRESS',
    currentPosition: 1,
    finishedAt: null,
    questions: intactQuestions(),
    ...overrides,
  };
}

describe('resolveQuizState', () => {
  it('sin intentos, el quiz está disponible', () => {
    expect(resolveQuizState([], NOW)).toEqual({ status: 'AVAILABLE' });
  });

  it('un intento aprobado gana sobre cualquier otro, aunque haya pasado un mes', () => {
    const passed = attempt({ status: 'PASSED', finishedAt: ago(30 * DAY) });
    const failed = attempt({ status: 'FAILED', finishedAt: ago(HOUR) });

    expect(resolveQuizState([failed, passed], NOW)).toEqual({ status: 'PASSED' });
  });

  it('un intento en curso sin cambios sigue en curso', () => {
    const inProgress = attempt({ currentPosition: 2 });

    expect(resolveQuizState([inProgress], NOW)).toEqual({
      status: 'IN_PROGRESS',
      attempt: inProgress,
    });
  });

  it('si borraron una de sus preguntas, queda disponible y avisa el cambio', () => {
    const questions = intactQuestions();
    const changed = attempt({
      questions: [questions[0], { ...questions[1], question: null }, questions[2]],
    });

    expect(resolveQuizState([changed], NOW)).toEqual({
      status: 'AVAILABLE',
      changedAttempt: changed,
    });
  });

  it('si editaron una de sus preguntas, aunque ya estuviera respondida, queda disponible y avisa el cambio', () => {
    const questions = intactQuestions();
    const changed = attempt({
      currentPosition: 2,
      questions: [{ ...questions[0], question: { version: 2 } }, questions[1], questions[2]],
    });

    expect(resolveQuizState([changed], NOW)).toEqual({
      status: 'AVAILABLE',
      changedAttempt: changed,
    });
  });

  it('6 días y 23 horas después de fallar sigue en cooldown', () => {
    const failedAt = ago(6 * DAY + 23 * HOUR);
    const failed = attempt({ status: 'FAILED', finishedAt: failedAt });

    expect(resolveQuizState([failed], NOW)).toEqual({
      status: 'COOLDOWN',
      retryAt: new Date(failedAt.getTime() + 7 * DAY),
    });
  });

  it('a los 7 días exactos del fallo vuelve a estar disponible', () => {
    const failed = attempt({ status: 'FAILED', finishedAt: ago(7 * DAY) });

    expect(resolveQuizState([failed], NOW)).toEqual({ status: 'AVAILABLE' });
  });

  it('el cooldown sale del fallo más reciente', () => {
    const old = attempt({ status: 'FAILED', finishedAt: ago(20 * DAY) });
    const recent = attempt({ status: 'FAILED', finishedAt: ago(DAY) });

    expect(resolveQuizState([recent, old], NOW)).toEqual({
      status: 'COOLDOWN',
      retryAt: new Date(NOW.getTime() + 6 * DAY),
    });
  });

  it('los intentos descartados se ignoran', () => {
    const discarded = attempt({ status: 'DISCARDED', finishedAt: ago(HOUR) });

    expect(resolveQuizState([discarded], NOW)).toEqual({ status: 'AVAILABLE' });
  });
});
