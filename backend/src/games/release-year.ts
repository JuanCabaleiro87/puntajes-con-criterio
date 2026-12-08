export const MIN_RELEASE_YEAR = 1970;

/** Un año de lanzamiento es válido si es un entero entre 1970 y el año actual según el reloj. */
export function isValidReleaseYear(year: number, now: Date): boolean {
  return Number.isInteger(year) && year >= MIN_RELEASE_YEAR && year <= now.getUTCFullYear();
}
