import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { gameDetail } from '@/test/fixtures/games';
import { passedQuiz } from '@/test/fixtures/quiz';
import { myRatingHandler, notRated, RATING_URL, rated } from '@/test/fixtures/rating';
import { gameReviewsHandler, publicReview } from '@/test/fixtures/reviews';
import { renderWithProviders } from '@/test/render';
import { server } from '@/test/server';
import { sessionHandler } from '@/test/session';
import { GameDetail } from './game-detail';

const GAME_URL = '/api/games/:id';

describe('GameDetail', () => {
  beforeEach(() => {
    // La sección para calificar pregunta por la sesión: estos tests son sin sesión. Y el detalle
    // pide las reseñas aprobadas: por defecto, ninguna.
    server.use(sessionHandler(null), gameReviewsHandler([]));
  });

  it('muestra los datos públicos del juego', async () => {
    const game = gameDetail({
      name: 'Hollow Knight',
      year: 2017,
      description: 'Un caballero explora un reino de insectos.',
      genres: [
        { id: 1, name: 'Acción' },
        { id: 9, name: 'Plataformas' },
      ],
      platforms: [
        { id: 1, name: 'PC' },
        { id: 11, name: 'Nintendo Switch' },
      ],
    });
    server.use(
      http.get(GAME_URL, ({ params }) =>
        params.id === game.id ? HttpResponse.json(game) : HttpResponse.json({}, { status: 404 }),
      ),
    );
    renderWithProviders(<GameDetail id={game.id} />);

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Hollow Knight' }),
    ).toBeInTheDocument();
    expect(screen.getByText('2017')).toBeInTheDocument();
    expect(screen.getByText('Un caballero explora un reino de insectos.')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Hollow Knight' })).toHaveAttribute(
      'src',
      game.imageUrl,
    );
    const genres = within(screen.getByRole('list', { name: 'Géneros' }));
    expect(genres.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      'Acción',
      'Plataformas',
    ]);
    const platforms = within(screen.getByRole('list', { name: 'Plataformas' }));
    expect(platforms.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      'PC',
      'Nintendo Switch',
    ]);
    expect(screen.getByText('Sin calificaciones todavía')).toBeInTheDocument();
  });

  it('muestra el promedio con la cantidad de calificaciones', async () => {
    const game = gameDetail({ name: 'Celeste', averageScore: 64, ratingCount: 1 });
    server.use(http.get(GAME_URL, () => HttpResponse.json(game)));
    renderWithProviders(<GameDetail id={game.id} />);

    expect(await screen.findByText('64 / 100 · 1 calificación')).toBeInTheDocument();
  });

  it('al calificar, el promedio del detalle se actualiza sin recargar', async () => {
    const user = userEvent.setup();
    let game = gameDetail({ name: 'Celeste' });
    server.use(
      sessionHandler('USER'),
      myRatingHandler(notRated()),
      http.get('/api/games/:gameId/quiz', () => HttpResponse.json(passedQuiz())),
      http.get(GAME_URL, () => HttpResponse.json(game)),
      http.post(RATING_URL, () => {
        game = { ...game, averageScore: 50, ratingCount: 1 };
        return HttpResponse.json(rated(50), { status: 201 });
      }),
    );
    renderWithProviders(<GameDetail id={game.id} />);

    await user.click(await screen.findByRole('button', { name: 'Calificar' }));
    await user.click(await screen.findByRole('button', { name: 'Calificar con 50' }));

    expect(await screen.findByText('50 / 100 · 1 calificación')).toBeInTheDocument();
  });

  it('muestra "no encontrado" si el juego no existe', async () => {
    server.use(
      http.get(GAME_URL, () =>
        HttpResponse.json({ statusCode: 404, message: 'No existe ese juego.' }, { status: 404 }),
      ),
    );
    renderWithProviders(<GameDetail id="no-existe" />);

    expect(
      await screen.findByRole('heading', { name: 'No encontramos ese juego' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Volver al catálogo' })).toHaveAttribute('href', '/');
  });

  it('si la API falla por otro motivo muestra un error', async () => {
    server.use(http.get(GAME_URL, () => HttpResponse.json({}, { status: 500 })));
    renderWithProviders(<GameDetail id="cualquiera" />);

    expect(await screen.findByRole('alert')).toHaveTextContent(/No pudimos cargar el juego/);
  });

  it('lista las reseñas aprobadas debajo de la sección para calificar', async () => {
    const game = gameDetail();
    server.use(
      http.get(GAME_URL, () => HttpResponse.json(game)),
      gameReviewsHandler([publicReview(1, { username: 'jugador', score: 85 })]),
    );
    renderWithProviders(<GameDetail id={game.id} />);

    const reviews = within(await screen.findByRole('list', { name: 'Reseñas' }));
    expect(reviews.getByText('jugador')).toBeInTheDocument();
  });
});
