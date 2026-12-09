import { type NextRequest, NextResponse } from 'next/server';
import { resolveRedirect } from '@/lib/auth/redirect';
import { readSession } from '@/lib/auth/session';

// La misma cookie que setea el backend al iniciar sesión.
const SESSION_COOKIE_NAME = 'session';

/** Redirige según la sesión antes de renderizar. Las APIs del backend validan todo igual. */
export async function proxy(request: NextRequest): Promise<NextResponse> {
  const session = await readSession(
    request.cookies.get(SESSION_COOKIE_NAME)?.value,
    process.env.JWT_SECRET,
  );
  const destination = resolveRedirect(request.nextUrl.pathname, session);
  return destination
    ? NextResponse.redirect(new URL(destination, request.url))
    : NextResponse.next();
}

export const config = {
  matcher: ['/admin/:path*', '/juegos/:id/quiz', '/ingresar', '/registro'],
};
