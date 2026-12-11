import { http, HttpResponse } from 'msw';
import type { MyRating } from '@/lib/rating/use-rating';

export const RATING_URL = '/api/games/:gameId/rating';

export const notRated = (): MyRating => ({ status: 'NONE' });

export const rated = (score: number): MyRating => ({
  status: 'PUBLISHED',
  score,
  ratedAt: '2026-12-05T10:30:00.000Z',
});

/** Responde la consulta de la calificación propia con la calificación dada. */
export function myRatingHandler(rating: MyRating) {
  return http.get(RATING_URL, () => HttpResponse.json(rating));
}

export const inReview = (score: number): MyRating => ({
  status: 'IN_REVIEW',
  score,
  ratedAt: '2026-12-05T10:30:00.000Z',
});

export const RATING_REJECTION_REASON = 'Eso habla de tu PC, no del juego.';

export const rejected = (score: number): MyRating => ({
  status: 'REJECTED',
  score,
  ratedAt: '2026-12-05T10:30:00.000Z',
  rejectionReason: RATING_REJECTION_REASON,
});
