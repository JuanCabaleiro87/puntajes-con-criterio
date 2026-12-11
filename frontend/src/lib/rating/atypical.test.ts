import { isAtypical, MAX_SCORE_DEVIATION, MIN_RATINGS_FOR_REVIEW } from './atypical';

// Los mismos casos que en el backend (`rating-rules.spec.ts`): la regla está en los dos lados.
describe('isAtypical', () => {
  it('la regla se activa con 5 calificaciones publicadas y más de 20 puntos', () => {
    expect(MIN_RATINGS_FOR_REVIEW).toBe(5);
    expect(MAX_SCORE_DEVIATION).toBe(20);
  });

  it('con menos de 5 calificaciones publicadas nunca es atípica', () => {
    expect(isAtypical(1, { average: 90, count: 4 })).toBe(false);
    expect(isAtypical(100, { average: 10, count: 0 })).toBe(false);
  });

  it('alejarse exactamente 20 puntos no es atípico, para ningún lado', () => {
    expect(isAtypical(60, { average: 80, count: 5 })).toBe(false);
    expect(isAtypical(100, { average: 80, count: 5 })).toBe(false);
  });

  it('alejarse 21 puntos es atípico, para los dos lados', () => {
    expect(isAtypical(59, { average: 80, count: 5 })).toBe(true);
    expect(isAtypical(99, { average: 78, count: 12 })).toBe(true);
  });

  it('compara contra el promedio exacto, no el redondeado', () => {
    expect(isAtypical(91, { average: 70.4, count: 5 })).toBe(true);
    expect(isAtypical(50, { average: 70.6, count: 5 })).toBe(true);
    expect(isAtypical(90, { average: 70.4, count: 5 })).toBe(false);
  });

  it('sin promedio no es atípica', () => {
    expect(isAtypical(1, { average: null, count: 5 })).toBe(false);
  });
});
