import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/api/client';
import { ApiError } from '@/api/errors';
import type { components } from '@/api/schema';
import { GAMES_QUERY_KEY } from '@/lib/games/use-games';

export type MyRating = components['schemas']['MyRatingDto'];
export type RateGameInput = components['schemas']['RateGameDto'];

export const myRatingQueryKey = (gameId: string) => ['rating', gameId] as const;

/** La calificación del usuario en un juego. Solo se pide con sesión (`enabled`). */
export function useMyRating(gameId: string, enabled = true) {
  return useQuery({
    queryKey: myRatingQueryKey(gameId),
    enabled,
    queryFn: async () => {
      const { data, error, response } = await api.GET('/api/games/{gameId}/rating', {
        params: { path: { gameId } },
      });
      if (!data) throw new ApiError(response.status, error);
      return data;
    },
  });
}

/**
 * Califica el juego. La respuesta reemplaza la calificación guardada en la caché, y el listado y
 * el detalle se vuelven a pedir para mostrar el promedio nuevo.
 */
export function useRateGame(gameId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body: RateGameInput) => {
      const { data, error, response } = await api.POST('/api/games/{gameId}/rating', {
        params: { path: { gameId } },
        body,
      });
      if (!data) throw new ApiError(response.status, error);
      return data;
    },
    onSuccess: async (rating) => {
      queryClient.setQueryData(myRatingQueryKey(gameId), rating);
      await queryClient.invalidateQueries({ queryKey: GAMES_QUERY_KEY });
    },
  });
}
