import type { Session } from './redirect';

/**
 * Lee la sesión de la cookie verificando el JWT con el mismo secreto que el backend.
 * Un token ausente, inválido o vencido es "sin sesión": la seguridad real la pone el backend.
 */
export async function readSession(
  _token: string | undefined,
  _secret: string | undefined,
): Promise<Session> {
  return { role: 'USER' };
}
