import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type InfiniteData,
} from '@tanstack/react-query';
import { api } from '@/api/client';
import { ApiError } from '@/api/errors';
import type { components } from '@/api/schema';

export type MyReview = components['schemas']['MyReviewDto'];
export type PublicReview = components['schemas']['PublicReviewDto'];
export type PublicReviewPage = components['schemas']['PublicReviewPageDto'];

export const myReviewQueryKey = (gameId: string) => ['review', gameId] as const;
export const gameReviewsQueryKey = (gameId: string) => ['reviews', gameId] as const;

/** ¿Quedan más páginas? Se usa para "Mostrar más". */
export function nextPageOf({ page, pageSize, total }: PublicReviewPage | PendingPage) {
  return page * pageSize < total ? page + 1 : undefined;
}

/** La última reseña propia del juego. Solo se pide con sesión (`enabled`). */
export function useMyReview(gameId: string, enabled = true) {
  return useQuery({
    queryKey: myReviewQueryKey(gameId),
    enabled,
    queryFn: async () => {
      const { data, error, response } = await api.GET('/api/games/{gameId}/review', {
        params: { path: { gameId } },
      });
      if (!data) throw new ApiError(response.status, error);
      return data;
    },
  });
}

/** Escribe la reseña: la respuesta (pendiente) reemplaza la reseña propia en la caché. */
export function useWriteReview(gameId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (text: string) => {
      const { data, error, response } = await api.POST('/api/games/{gameId}/review', {
        params: { path: { gameId } },
        body: { text },
      });
      if (!data) throw new ApiError(response.status, error);
      return data;
    },
    onSuccess: (review) => {
      queryClient.setQueryData(myReviewQueryKey(gameId), review);
    },
  });
}

/** Las reseñas aprobadas del juego, de a una página por vez. */
export function useGameReviews(gameId: string) {
  return useInfiniteQuery({
    queryKey: gameReviewsQueryKey(gameId),
    initialPageParam: 1,
    getNextPageParam: nextPageOf,
    queryFn: async ({ pageParam }) => {
      const { data, error, response } = await api.GET('/api/games/{gameId}/reviews', {
        params: { path: { gameId }, query: { page: pageParam } },
      });
      if (!data) throw new ApiError(response.status, error);
      return data;
    },
  });
}

export type PendingReview = components['schemas']['PendingReviewDto'];
type PendingPage = components['schemas']['PendingReviewPageDto'];
export type PendingReviewsData = InfiniteData<PendingPage, number>;

export const PENDING_REVIEWS_QUERY_KEY = ['admin', 'reviews', 'pending'] as const;

/** Las reseñas pendientes para moderar, de la más vieja a la más nueva. */
export function usePendingReviews() {
  return useInfiniteQuery({
    queryKey: PENDING_REVIEWS_QUERY_KEY,
    initialPageParam: 1,
    getNextPageParam: nextPageOf,
    queryFn: async ({ pageParam }) => {
      const { data, error, response } = await api.GET('/api/admin/reviews/pending', {
        params: { query: { page: pageParam } },
      });
      if (!data) throw new ApiError(response.status, error);
      return data;
    },
  });
}

export type ReviewDecisionInput = { id: string; reason?: string };

/**
 * Aprueba una reseña, o la rechaza si viene un motivo. Haya salido bien o no (otro admin pudo
 * decidirla antes), se vuelven a pedir las pendientes.
 */
export function useDecideReview() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, reason }: ReviewDecisionInput) => {
      const params = { path: { id } };
      const { data, error, response } =
        reason === undefined
          ? await api.POST('/api/admin/reviews/{id}/approve', { params })
          : await api.POST('/api/admin/reviews/{id}/reject', { params, body: { reason } });
      if (!data) throw new ApiError(response.status, error);
      return data;
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: PENDING_REVIEWS_QUERY_KEY }),
  });
}
