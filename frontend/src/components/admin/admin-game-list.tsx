'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useState } from 'react';
import { api } from '@/api/client';
import { ApiError, UNEXPECTED_ERROR_MESSAGE } from '@/api/errors';
import { Button, buttonVariants } from '@/components/ui/button';
import { DEFAULT_PAGE_SIZE } from '@/lib/games/catalog-params';
import { GAMES_QUERY_KEY, useGamePage } from '@/lib/games/use-games';
import { ConfirmDialog } from './confirm-dialog';

export const ADMIN_GAMES_PATH = '/admin/juegos';

async function deleteGame(id: string) {
  const { response } = await api.DELETE('/api/admin/games/{id}', { params: { path: { id } } });
  if (!response.ok) throw new ApiError(response.status);
}

/** Los juegos activos, con acciones para editarlos y darlos de baja. */
export function AdminGameList() {
  const [page, setPage] = useState(1);
  const queryClient = useQueryClient();
  const { data, isPending, isError } = useGamePage({ page, pageSize: DEFAULT_PAGE_SIZE });

  const remove = useMutation({
    mutationFn: deleteGame,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: GAMES_QUERY_KEY }),
  });

  const newGameLink = (
    <Link href={`${ADMIN_GAMES_PATH}/nuevo`} className={buttonVariants()}>
      Nuevo juego
    </Link>
  );

  if (isPending) return <p className="text-muted-foreground">Cargando juegos…</p>;
  if (isError) {
    return (
      <p role="alert" className="text-destructive">
        {UNEXPECTED_ERROR_MESSAGE}
      </p>
    );
  }

  const lastPage = Math.max(1, Math.ceil(data.total / DEFAULT_PAGE_SIZE));

  return (
    <section className="flex flex-col gap-4">
      <div>{newGameLink}</div>
      {remove.isError && (
        <p role="alert" className="text-destructive">
          No pudimos dar de baja el juego. {UNEXPECTED_ERROR_MESSAGE}
        </p>
      )}
      {data.total === 0 ? (
        <p className="text-muted-foreground">Todavía no cargaste ningún juego.</p>
      ) : (
        <table className="w-full text-sm">
          <thead className="text-muted-foreground text-left">
            <tr>
              <th className="py-2 font-medium">Nombre</th>
              <th className="py-2 font-medium">Año</th>
              <th className="py-2 font-medium">
                <span className="sr-only">Acciones</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {data.items.map((game) => (
              <tr key={game.id} className="border-t">
                <td className="py-2">{game.name}</td>
                <td className="py-2">{game.year}</td>
                <td className="flex justify-end gap-2 py-2">
                  <Link
                    href={`${ADMIN_GAMES_PATH}/${game.id}`}
                    className={buttonVariants({ variant: 'outline', size: 'sm' })}
                  >
                    Editar
                  </Link>
                  <ConfirmDialog
                    actionLabel="Dar de baja"
                    title={`¿Dar de baja ${game.name}?`}
                    description={`${game.name} deja de aparecer en el catálogo. Sus datos quedan guardados.`}
                    disabled={remove.isPending}
                    onConfirm={() => remove.mutate(game.id)}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {lastPage > 1 && (
        <nav aria-label="Paginación" className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => setPage(page - 1)}
          >
            Anterior
          </Button>
          <span className="text-sm">
            Página {page} de {lastPage}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= lastPage}
            onClick={() => setPage(page + 1)}
          >
            Siguiente
          </Button>
        </nav>
      )}
    </section>
  );
}
