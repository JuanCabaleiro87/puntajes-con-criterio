export const SESSION_COOKIE_NAME = 'session';

/** Intentos de inicio de sesión permitidos por origen y por minuto. */
export const LOGIN_ATTEMPTS_PER_MINUTE = 5;
export const LOGIN_THROTTLE_WINDOW_MS = 60_000;

/** La sesión dura 7 días y no se renueva: al vencer, hay que volver a ingresar. */
export const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60;
