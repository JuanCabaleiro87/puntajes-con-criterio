import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/api/client';
import { ApiError } from '@/api/errors';
import type { components } from '@/api/schema';
import { GAMES_QUERY_KEY } from '@/lib/games/use-games';

export type RatingInReview = components['schemas']['InReviewRatingDto'];
type InReviewPage = components['schemas']['InReviewRatingPageDto'];

export const RATINGS_IN_REVIEW_QUERY_KEY = ['admin', 'ratings', 'in-review'] as const;

const nextPageOf = ({ page, pageSize, total }: InReviewPage) =>
  page * pageSize < total ? page + 1 : undefined;

/** Las calificaciones atípicas en revisión, de la más vieja a la más nueva. */
export function useRatingsInReview() {
  return useInfiniteQuery({
    queryKey: RATINGS_IN_REVIEW_QUERY_KEY,
    initialPageParam: 1,
    getNextPageParam: nextPageOf,
    queryFn: async ({ pageParam }) => {
      const { data, error, response } = await api.GET('/api/admin/ratings/in-review', {
        params: { query: { page: pageParam } },
      });
      if (!data) throw new ApiError(response.status, error);
      return data;
    },
  });
}

export type RatingDecisionInput = { id: string; reason?: string };

/**
 * Aprueba una calificación en revisión, o la rechaza si viene un motivo. Haya salido bien o no
 * (otro admin pudo decidirla antes), se vuelven a pedir las en revisión y los juegos, porque
 * aprobar cambia el promedio.
 */
export function useDecideRating() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, reason }: RatingDecisionInput) => {
      const params = { path: { id } };
      const { data, error, response } =
        reason === undefined
          ? await api.POST('/api/admin/ratings/{id}/approve', { params })
          : await api.POST('/api/admin/ratings/{id}/reject', { params, body: { reason } });
      if (!data) throw new ApiError(response.status, error);
      return data;
    },
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: RATINGS_IN_REVIEW_QUERY_KEY }),
        queryClient.invalidateQueries({ queryKey: GAMES_QUERY_KEY }),
      ]),
  });
}
