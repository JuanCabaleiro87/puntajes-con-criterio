import { http, HttpResponse } from 'msw';

const ME_URL = '/api/auth/me';

/** Responde `/api/auth/me` como si hubiera una sesión con ese rol, o sin sesión con null. */
export function sessionHandler(role: 'USER' | 'ADMIN' | null) {
  return http.get(ME_URL, () =>
    role
      ? HttpResponse.json({ id: '7c1e2f30-1b5a-4c8d-9e0f-123456789abc', username: 'jugador', role })
      : HttpResponse.json({ statusCode: 401, message: 'Unauthorized' }, { status: 401 }),
  );
}
