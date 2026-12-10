/**
 * La fecha de una reseña, para mostrarle al usuario (por ejemplo "8 de diciembre de 2026"). Sin
 * `timeZone` usa la del navegador.
 */
export function formatReviewDate(date: string, timeZone?: string): string {
  return new Intl.DateTimeFormat('es-AR', { dateStyle: 'long', timeZone }).format(new Date(date));
}
