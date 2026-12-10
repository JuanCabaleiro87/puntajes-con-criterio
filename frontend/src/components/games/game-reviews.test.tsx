import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { gameReviewsHandler, publicReview } from '@/test/fixtures/reviews';
import { renderWithProviders } from '@/test/render';
import { server } from '@/test/server';
import { GameReviews } from './game-reviews';

const GAME_ID = '00000000-0000-4000-8000-000000000001';

const reviewList = () => screen.findByRole('list', { name: 'Reseñas' });

describe('GameReviews', () => {
  it('muestra el usuario, su puntaje con el texto, la fecha y la reseña', async () => {
    server.use(
      gameReviewsHandler([
        publicReview(1, {
          username: 'jugador',
          score: 85,
          text: 'Un plataformas exigente y con mucho corazón.',
          approvedAt: '2026-12-08T15:00:00.000Z',
        }),
      ]),
    );
    renderWithProviders(<GameReviews gameId={GAME_ID} />);

    const review = within(await reviewList()).getByRole('listitem');
    expect(within(review).getByText('jugador')).toBeInTheDocument();
    expect(within(review).getByText('85 · ¡Juegazo!')).toBeInTheDocument();
    expect(within(review).getByText('8 de diciembre de 2026')).toBeInTheDocument();
    expect(
      within(review).getByText('Un plataformas exigente y con mucho corazón.'),
    ).toBeInTheDocument();
  });

  it('muestra el HTML como texto y respeta los saltos de línea', async () => {
    const text = '<b>Negrita</b> que no es negrita.\nY una segunda línea.';
    server.use(gameReviewsHandler([publicReview(1, { text })]));
    renderWithProviders(<GameReviews gameId={GAME_ID} />);

    const review = within(await reviewList()).getByRole('listitem');
    const body = within(review).getByText((_, element) => element?.textContent === text);
    expect(body).toHaveClass('whitespace-pre-line');
    expect(review.querySelector('b')).toBeNull();
  });

  it('"Mostrar más" trae las que faltan y después desaparece', async () => {
    const user = userEvent.setup();
    server.use(gameReviewsHandler(Array.from({ length: 12 }, (_, i) => publicReview(i + 1))));
    renderWithProviders(<GameReviews gameId={GAME_ID} />);

    const list = await reviewList();
    expect(within(list).getAllByRole('listitem')).toHaveLength(10);

    await user.click(screen.getByRole('button', { name: 'Mostrar más' }));

    expect(await screen.findByText('jugador12')).toBeInTheDocument();
    expect(within(list).getAllByRole('listitem')).toHaveLength(12);
    expect(screen.queryByRole('button', { name: 'Mostrar más' })).not.toBeInTheDocument();
  });

  it('sin reseñas aprobadas muestra un aviso', async () => {
    server.use(gameReviewsHandler([]));
    renderWithProviders(<GameReviews gameId={GAME_ID} />);

    expect(
      await screen.findByText('Todavía no hay reseñas. La primera puede ser la tuya.'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'Reseñas' })).not.toBeInTheDocument();
  });
});
