import { screen } from '@testing-library/react';
import { ratingInReview, ratingsInReviewHandler } from '@/test/fixtures/ratings-in-review';
import { renderWithProviders } from '@/test/render';
import { server } from '@/test/server';
import { RatingsInReviewLink } from './ratings-in-review-link';

describe('RatingsInReviewLink', () => {
  it('lleva a la moderación con la cantidad de calificaciones en revisión', async () => {
    server.use(ratingsInReviewHandler([1, 2].map((i) => ratingInReview(i))));
    renderWithProviders(<RatingsInReviewLink />);

    expect(
      await screen.findByRole('link', { name: 'Calificaciones en revisión (2)' }),
    ).toHaveAttribute('href', '/admin/calificaciones');
  });

  it('mientras carga, el enlace ya está, sin la cantidad', () => {
    server.use(ratingsInReviewHandler([]));
    renderWithProviders(<RatingsInReviewLink />);

    expect(screen.getByRole('link', { name: 'Calificaciones en revisión' })).toHaveAttribute(
      'href',
      '/admin/calificaciones',
    );
  });
});
