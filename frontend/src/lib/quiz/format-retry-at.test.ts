import { formatRetryAt } from './format-retry-at';

describe('formatRetryAt', () => {
  it('muestra el día, la fecha y la hora en formato de 24 horas', () => {
    expect(formatRetryAt('2026-06-08T22:30:00.000Z', 'UTC')).toBe(
      'lunes, 8 de junio de 2026, 22:30',
    );
  });

  it('usa la zona horaria pedida', () => {
    expect(formatRetryAt('2026-06-08T22:30:00.000Z', 'America/Argentina/Buenos_Aires')).toBe(
      'lunes, 8 de junio de 2026, 19:30',
    );
  });
});
