import { http, HttpResponse } from 'msw';
import type {
  MyReview,
  PendingReview,
  PublicReview,
  PublicReviewPage,
} from '@/lib/reviews/use-reviews';

export const MY_REVIEW_URL = '/api/games/:gameId/review';
export const GAME_REVIEWS_URL = '/api/games/:gameId/reviews';
export const PENDING_REVIEWS_URL = '/api/admin/reviews/pending';
export const APPROVE_REVIEW_URL = '/api/admin/reviews/:id/approve';
export const REJECT_REVIEW_URL = '/api/admin/reviews/:id/reject';

export const REVIEW_TEXT = 'Un plataformas exigente y con mucho corazón.';
export const REJECTION_REASON = 'Contiene spoilers del final sin avisar.';

export const noReview = (): MyReview => ({ status: 'NONE' });

export const myReview = (
  status: 'PENDING' | 'APPROVED' | 'REJECTED',
  text = REVIEW_TEXT,
): MyReview => ({
  status,
  text,
  createdAt: '2026-12-08T15:00:00.000Z',
  ...(status === 'REJECTED' ? { rejectionReason: REJECTION_REASON } : {}),
});

/** Responde la consulta de la reseña propia con la reseña dada. */
export function myReviewHandler(review: MyReview) {
  return http.get(MY_REVIEW_URL, () => HttpResponse.json(review));
}

export const publicReview = (i: number, overrides: Partial<PublicReview> = {}): PublicReview => ({
  id: `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`,
  username: `jugador${i}`,
  score: 85,
  text: `Reseña número ${i}, con texto suficiente.`,
  approvedAt: '2026-12-08T15:00:00.000Z',
  ...overrides,
});

const PAGE_SIZE = 10;

/** Responde el listado público paginando las reseñas dadas de a 10. */
export function gameReviewsHandler(reviews: PublicReview[]) {
  return http.get(GAME_REVIEWS_URL, ({ request }) => {
    const page = Number(new URL(request.url).searchParams.get('page') ?? '1');
    const body: PublicReviewPage = {
      items: reviews.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
      total: reviews.length,
      page,
      pageSize: PAGE_SIZE,
    };
    return HttpResponse.json(body);
  });
}

export const pendingReview = (
  i: number,
  overrides: Partial<PendingReview> = {},
): PendingReview => ({
  id: `00000000-0000-4000-9000-${String(i).padStart(12, '0')}`,
  game: { id: '11111111-1111-4111-8111-111111111111', name: 'Celeste' },
  username: `jugador${i}`,
  score: 85,
  text: `Reseña pendiente número ${i}.`,
  createdAt: '2026-12-08T15:00:00.000Z',
  mine: false,
  ...overrides,
});

/** Responde las pendientes con la lista dada, en una sola página de 20. */
export function pendingReviewsHandler(reviews: PendingReview[]) {
  return http.get(PENDING_REVIEWS_URL, () =>
    HttpResponse.json({ items: reviews, total: reviews.length, page: 1, pageSize: 20 }),
  );
}
