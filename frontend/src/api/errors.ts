/** Respuesta no exitosa de la API, con su código y, si los trae, los mensajes del servidor. */
export class ApiError extends Error {
  readonly messages: string[];

  constructor(
    readonly status: number,
    body?: unknown,
  ) {
    super(`La API respondió ${status}.`);
    this.messages = messagesOf(body);
  }
}

/** Nest manda `message` como texto o como lista (los errores de validación). */
function messagesOf(body: unknown): string[] {
  if (typeof body !== 'object' || body === null || !('message' in body)) return [];
  const { message } = body;
  if (typeof message === 'string') return [message];
  if (Array.isArray(message)) {
    return message.filter((item): item is string => typeof item === 'string');
  }
  return [];
}

export const HTTP_BAD_REQUEST = 400;
export const HTTP_UNAUTHORIZED = 401;
export const HTTP_FORBIDDEN = 403;
export const HTTP_NOT_FOUND = 404;
export const HTTP_CONFLICT = 409;
export const HTTP_UNPROCESSABLE_ENTITY = 422;
export const HTTP_TOO_MANY_REQUESTS = 429;

export const TOO_MANY_REQUESTS_MESSAGE =
  'Demasiados intentos seguidos. Respirá hondo y probá de nuevo en un minuto.';
export const UNEXPECTED_ERROR_MESSAGE =
  'Algo salió mal de nuestro lado. Probá de nuevo en un rato.';

/**
 * El mensaje para mostrar ante un error al guardar: los del servidor si son de validación o de
 * conflicto (vienen en español y pensados para el usuario), y uno genérico para el resto.
 */
export function saveErrorMessage(error: unknown): string {
  if (
    error instanceof ApiError &&
    (error.status === HTTP_BAD_REQUEST || error.status === HTTP_CONFLICT) &&
    error.messages.length > 0
  ) {
    return error.messages.join(' ');
  }
  return UNEXPECTED_ERROR_MESSAGE;
}
