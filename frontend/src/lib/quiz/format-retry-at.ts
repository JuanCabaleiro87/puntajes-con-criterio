/**
 * La fecha desde la que se puede reintentar el quiz, para mostrarle al usuario. Sin `timeZone`
 * usa la del navegador; los tests la fijan para no depender del entorno.
 */
export function formatRetryAt(retryAt: string, timeZone?: string): string {
  return new Intl.DateTimeFormat('es-AR', {
    dateStyle: 'full',
    timeStyle: 'short',
    hourCycle: 'h23',
    timeZone,
  }).format(new Date(retryAt));
}
