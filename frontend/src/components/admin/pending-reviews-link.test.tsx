import { screen } from '@testing-library/react';
import { pendingReview, pendingReviewsHandler } from '@/test/fixtures/reviews';
import { renderWithProviders } from '@/test/render';
import { server } from '@/test/server';
import { PendingReviewsLink } from './pending-reviews-link';

describe('PendingReviewsLink', () => {
  it('lleva a la moderación con la cantidad de pendientes', async () => {
    server.use(pendingReviewsHandler([1, 2, 3].map((i) => pendingReview(i))));
    renderWithProviders(<PendingReviewsLink />);

    expect(await screen.findByRole('link', { name: 'Reseñas pendientes (3)' })).toHaveAttribute(
      'href',
      '/admin/resenas',
    );
  });

  it('mientras carga, el enlace ya está, sin la cantidad', () => {
    server.use(pendingReviewsHandler([]));
    renderWithProviders(<PendingReviewsLink />);

    expect(screen.getByRole('link', { name: 'Reseñas pendientes' })).toHaveAttribute(
      'href',
      '/admin/resenas',
    );
  });
});
