import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import type { QuizState } from '@/lib/quiz/use-quiz';
import { formatRetryAt } from '@/lib/quiz/format-retry-at';
import {
  availableQuiz,
  passedQuiz,
  quizChanged,
  quizInCooldown,
  quizInProgress,
  RETRY_AT,
} from '@/test/fixtures/quiz';
import { myRatingHandler, notRated, RATING_URL, rated } from '@/test/fixtures/rating';
import { renderWithProviders } from '@/test/render';
import { server } from '@/test/server';
import { sessionHandler } from '@/test/session';
import { RatingSection } from './rating-section';

const GAME_ID = '5107682c-aed7-4480-9df6-c93a846d1546';
const GAME_PATH = `/juegos/${GAME_ID}`;
const QUIZ_URL = '/api/games/:gameId/quiz';

function withQuizState(state: QuizState) {
  server.use(
    sessionHandler('USER'),
    myRatingHandler(notRated()),
    http.get(QUIZ_URL, () => HttpResponse.json(state)),
  );
}

describe('RatingSection', () => {
  it('sin sesión invita a ingresar y volver al juego, sin pedir el quiz', async () => {
    const quizRequests = vi.fn();
    const ratingRequests = vi.fn();
    server.use(
      sessionHandler(null),
      http.get(QUIZ_URL, quizRequests),
      http.get(RATING_URL, ratingRequests),
    );
    renderWithProviders(<RatingSection gameId={GAME_ID} />);

    const link = await screen.findByRole('link', { name: 'Iniciá sesión para calificar' });

    expect(link).toHaveAttribute('href', `/ingresar?next=${encodeURIComponent(GAME_PATH)}`);
    expect(quizRequests).not.toHaveBeenCalled();
    expect(ratingRequests).not.toHaveBeenCalled();
  });

  it.each([
    ['disponible', availableQuiz()],
    ['descartado por cambios en las preguntas', quizChanged()],
  ])('con el quiz %s ofrece responderlo', async (_, state) => {
    withQuizState(state);
    renderWithProviders(<RatingSection gameId={GAME_ID} />);

    const link = await screen.findByRole('link', { name: 'Responder el quiz' });

    expect(link).toHaveAttribute('href', `${GAME_PATH}/quiz`);
  });

  it('con el quiz en curso ofrece seguirlo', async () => {
    withQuizState(quizInProgress(2));
    renderWithProviders(<RatingSection gameId={GAME_ID} />);

    const link = await screen.findByRole('link', { name: 'Seguir con el quiz' });

    expect(link).toHaveAttribute('href', `${GAME_PATH}/quiz`);
  });

  it('con el quiz aprobado y sin calificar muestra el formulario', async () => {
    withQuizState(passedQuiz());
    renderWithProviders(<RatingSection gameId={GAME_ID} />);

    expect(await screen.findByRole('spinbutton', { name: 'Puntaje' })).toHaveValue(50);
    expect(screen.getByRole('button', { name: 'Calificar' })).toBeInTheDocument();
  });

  it('ya calificado muestra su puntaje y vuelve al catálogo, sin pedir el quiz', async () => {
    const quizRequests = vi.fn();
    server.use(
      sessionHandler('USER'),
      myRatingHandler(rated(85)),
      http.get(QUIZ_URL, quizRequests),
    );
    renderWithProviders(<RatingSection gameId={GAME_ID} />);

    expect(
      await screen.findByText('Ya calificaste este juego: le diste 85 · ¡Juegazo!'),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Volver al catálogo' })).toHaveAttribute('href', '/');
    expect(screen.queryByRole('button', { name: 'Calificar' })).not.toBeInTheDocument();
    expect(quizRequests).not.toHaveBeenCalled();
  });

  it('al confirmar la calificación pasa a mostrarla', async () => {
    const user = userEvent.setup();
    withQuizState(passedQuiz());
    server.use(http.post(RATING_URL, () => HttpResponse.json(rated(50), { status: 201 })));
    renderWithProviders(<RatingSection gameId={GAME_ID} />);

    await user.click(await screen.findByRole('button', { name: 'Calificar' }));
    await user.click(await screen.findByRole('button', { name: 'Calificar con 50' }));

    expect(
      await screen.findByText('Ya calificaste este juego: le diste 50 · Jugable'),
    ).toBeInTheDocument();
  });

  it('en cooldown lo manda a jugar y le dice desde cuándo puede volver', async () => {
    withQuizState(quizInCooldown());
    renderWithProviders(<RatingSection gameId={GAME_ID} />);

    expect(
      await screen.findByText(new RegExp(`volvé el ${formatRetryAt(RETRY_AT)}`)),
    ).toBeInTheDocument();
    expect(screen.getByText(/Andá a terminar el juego/)).toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });
});
