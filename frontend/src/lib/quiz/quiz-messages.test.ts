import { formatRetryAt } from './format-retry-at';
import { cooldownMessage } from './quiz-messages';

describe('cooldownMessage', () => {
  it('con la fecha, dice desde cuándo puede volver', () => {
    const retryAt = '2026-06-08T22:30:00.000Z';

    expect(cooldownMessage(retryAt)).toBe(
      `Andá a terminar el juego y volvé el ${formatRetryAt(retryAt)}.`,
    );
  });

  it('sin la fecha, no muestra una fecha inválida', () => {
    expect(cooldownMessage(undefined)).toBe('Andá a terminar el juego y volvé en una semana.');
  });
});
