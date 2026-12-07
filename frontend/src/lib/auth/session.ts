import { jwtVerify } from 'jose';
import type { Role, Session } from './redirect';

const ROLES: readonly Role[] = ['USER', 'ADMIN'];

function isRole(value: unknown): value is Role {
  return ROLES.includes(value as Role);
}

/**
 * Lee la sesión de la cookie verificando el JWT con el mismo secreto que el backend.
 * Un token ausente, inválido o vencido es "sin sesión": la seguridad real la pone el backend.
 */
export async function readSession(
  token: string | undefined,
  secret: string | undefined,
): Promise<Session> {
  if (!token || !secret) return null;
  try {
    const { payload } = await jwtVerify(token, new TextEncoder().encode(secret), {
      algorithms: ['HS256'],
    });
    return isRole(payload.role) ? { role: payload.role } : null;
  } catch {
    return null;
  }
}
