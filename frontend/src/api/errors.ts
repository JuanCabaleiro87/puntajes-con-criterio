/** Respuesta no exitosa de la API, con su código para decidir qué mostrar. */
export class ApiError extends Error {
  constructor(readonly status: number) {
    super(`La API respondió ${status}.`);
  }
}

export const HTTP_CONFLICT = 409;
export const HTTP_UNAUTHORIZED = 401;
export const HTTP_TOO_MANY_REQUESTS = 429;

export const TOO_MANY_REQUESTS_MESSAGE =
  'Demasiados intentos seguidos. Respirá hondo y probá de nuevo en un minuto.';
export const UNEXPECTED_ERROR_MESSAGE =
  'Algo salió mal de nuestro lado. Probá de nuevo en un rato.';

export const HTTP_NOT_FOUND = 404;
