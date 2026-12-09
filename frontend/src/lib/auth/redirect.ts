import type { components } from '@/api/schema';

export type Role = components['schemas']['Role'];

/** Lo que el proxy sabe de la sesión: solo el rol del token, o null si no hay sesión válida. */
export type Session = { role: Role } | null;

export const HOME_PATH = '/';
export const LOGIN_PATH = '/ingresar';
export const REGISTER_PATH = '/registro';
export const ADMIN_PATH = '/admin';

const GUEST_ONLY_PATHS = new Set([LOGIN_PATH, REGISTER_PATH]);

function isAdminPath(path: string): boolean {
  return path === ADMIN_PATH || path.startsWith(`${ADMIN_PATH}/`);
}

/** La página del quiz de un juego: `/juegos/<id>/quiz`. */
const QUIZ_PATH = /^\/juegos\/[^/]+\/quiz$/;

const loginWithNext = (path: string) => `${LOGIN_PATH}?next=${encodeURIComponent(path)}`;

/** Adónde redirigir a quien pide `path`, o null si puede pasar. */
export function resolveRedirect(path: string, session: Session): string | null {
  if (isAdminPath(path)) {
    if (!session) return loginWithNext(path);
    return session.role === 'ADMIN' ? null : HOME_PATH;
  }
  if (QUIZ_PATH.test(path)) return session ? null : loginWithNext(path);
  if (session && GUEST_ONLY_PATHS.has(path)) return HOME_PATH;
  return null;
}

/**
 * El destino de `?next=` solo si es una ruta de este sitio. Cualquier otra cosa
 * (otro dominio, `//host` o `/\host`) va a la página inicial, para no abrir un redirect.
 */
export function safeNextPath(next: string | null): string {
  if (!next?.startsWith('/') || next.startsWith('//') || next.startsWith('/\\')) return HOME_PATH;
  return next;
}
