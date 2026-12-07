import type { components } from '@/api/schema';

export type Role = components['schemas']['Role'];

/** Lo que el proxy sabe de la sesión: solo el rol del token, o null si no hay sesión válida. */
export type Session = { role: Role } | null;

export const HOME_PATH = '/';
export const LOGIN_PATH = '/ingresar';
export const REGISTER_PATH = '/registro';
export const ADMIN_PATH = '/admin';

/** Adónde redirigir a quien pide `path`, o null si puede pasar. */
export function resolveRedirect(_path: string, _session: Session): string | null {
  return null;
}
