import { useQuery } from '@tanstack/react-query';
import { api } from '@/api/client';
import { ApiError } from '@/api/errors';
import type { CatalogParams } from './catalog-params';

/** Prefijo de las consultas de juegos: invalidarlo refresca el listado y los detalles. */
export const GAMES_QUERY_KEY = ['games'] as const;

export function useGamePage({ page, pageSize }: CatalogParams) {
  return useQuery({
    queryKey: [...GAMES_QUERY_KEY, 'page', page, pageSize],
    queryFn: async () => {
      const { data, response } = await api.GET('/api/games', {
        params: { query: { page, pageSize } },
      });
      if (!data) throw new ApiError(response.status);
      return data;
    },
  });
}

export const gameQueryKey = (id: string) => [...GAMES_QUERY_KEY, 'detail', id] as const;

/** El detalle público de un juego. Un 404 llega como `ApiError` con ese código. */
export function useGame(id: string) {
  return useQuery({
    queryKey: gameQueryKey(id),
    queryFn: async () => {
      const { data, response } = await api.GET('/api/games/{id}', { params: { path: { id } } });
      if (!data) throw new ApiError(response.status);
      return data;
    },
  });
}
