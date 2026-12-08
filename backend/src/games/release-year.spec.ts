import { describe, expect, it } from 'vitest';
import { isValidReleaseYear, MIN_RELEASE_YEAR } from './release-year.js';

describe('isValidReleaseYear', () => {
  const now = new Date('2026-12-08T12:00:00Z');

  it('acepta desde 1970 hasta el año actual', () => {
    expect(isValidReleaseYear(MIN_RELEASE_YEAR, now)).toBe(true);
    expect(isValidReleaseYear(1998, now)).toBe(true);
    expect(isValidReleaseYear(2026, now)).toBe(true);
  });

  it('rechaza los años anteriores a 1970', () => {
    expect(isValidReleaseYear(1969, now)).toBe(false);
  });

  it('rechaza los años futuros', () => {
    expect(isValidReleaseYear(2027, now)).toBe(false);
  });

  it('toma el año actual del reloj recibido', () => {
    expect(isValidReleaseYear(2027, new Date('2027-01-01T12:00:00Z'))).toBe(true);
  });

  it('rechaza los años que no son enteros', () => {
    expect(isValidReleaseYear(1998.5, now)).toBe(false);
    expect(isValidReleaseYear(Number.NaN, now)).toBe(false);
  });
});
