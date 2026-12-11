import { http, HttpResponse } from 'msw';
import type { RatingInReview } from '@/lib/rating/use-ratings-in-review';

export const RATINGS_IN_REVIEW_URL = '/api/admin/ratings/in-review';
export const APPROVE_RATING_URL = '/api/admin/ratings/:id/approve';
export const REJECT_RATING_URL = '/api/admin/ratings/:id/reject';

export const ratingInReview = (
  i: number,
  overrides: Partial<RatingInReview> = {},
): RatingInReview => ({
  id: `00000000-0000-4000-a000-${String(i).padStart(12, '0')}`,
  game: {
    id: '11111111-1111-4111-8111-111111111111',
    name: 'Celeste',
    averageScore: 88.4,
    ratingCount: 5,
  },
  username: `jugador${i}`,
  score: 15,
  justification: `Justificación número ${i}, bien explicada.`,
  createdAt: '2026-12-08T15:00:00.000Z',
  mine: false,
  ...overrides,
});

/** Responde las calificaciones en revisión con la lista dada, en una sola página de 20. */
export function ratingsInReviewHandler(ratings: RatingInReview[]) {
  return http.get(RATINGS_IN_REVIEW_URL, () =>
    HttpResponse.json({ items: ratings, total: ratings.length, page: 1, pageSize: 20 }),
  );
}
