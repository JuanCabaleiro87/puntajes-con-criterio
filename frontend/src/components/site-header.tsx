'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api } from '@/api/client';
import { ApiError } from '@/api/errors';
import { Button } from '@/components/ui/button';
import { SESSION_QUERY_KEY, useSession } from '@/lib/auth/use-session';

async function logOut() {
  const { response } = await api.POST('/api/auth/logout');
  if (!response.ok) throw new ApiError(response.status);
}

/** Encabezado del sitio: muestra la sesión y los links según quién está mirando. */
export function SiteHeader() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: user, isPending } = useSession();

  const signOut = useMutation({
    mutationFn: logOut,
    onSuccess: () => {
      queryClient.setQueryData(SESSION_QUERY_KEY, null);
      router.push('/');
      router.refresh();
    },
  });

  return (
    <header className="border-b">
      <nav className="mx-auto flex max-w-4xl items-center justify-between gap-4 p-4">
        <Link href="/" className="font-semibold">
          Puntajes con criterio
        </Link>
        {/* Mientras se consulta la sesión no se muestra nada, para no parpadear entre estados. */}
        {!isPending && (
          <div className="flex items-center gap-3 text-sm">
            {user ? (
              <>
                {user.role === 'ADMIN' && <Link href="/admin">Administración</Link>}
                <span className="text-muted-foreground">{user.username}</span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={signOut.isPending}
                  onClick={() => signOut.mutate()}
                >
                  Salir
                </Button>
              </>
            ) : (
              <>
                <Link href="/ingresar">Ingresar</Link>
                <Link href="/registro">Crear cuenta</Link>
              </>
            )}
          </div>
        )}
      </nav>
    </header>
  );
}
