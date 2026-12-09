import { screen } from '@testing-library/react';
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
import { renderWithProviders } from '@/test/render';
import { server } from '@/test/server';
import { sessionHandler } from '@/test/session';
import { QuizCallToAction } from './quiz-call-to-action';

const GAME_ID = '5107682c-aed7-4480-9df6-c93a846d1546';
const GAME_PATH = `/juegos/${GAME_ID}`;
const QUIZ_URL = '/api/games/:gameId/quiz';

function withQuizState(state: QuizState) {
  server.use(
    sessionHandler('USER'),
    http.get(QUIZ_URL, () => HttpResponse.json(state)),
  );
}

describe('QuizCallToAction', () => {
  it('sin sesión invita a ingresar y volver al juego, sin pedir el quiz', async () => {
    const quizRequests = vi.fn();
    server.use(sessionHandler(null), http.get(QUIZ_URL, quizRequests));
    renderWithProviders(<QuizCallToAction gameId={GAME_ID} />);

    const link = await screen.findByRole('link', { name: 'Iniciá sesión para calificar' });

    expect(link).toHaveAttribute('href', `/ingresar?next=${encodeURIComponent(GAME_PATH)}`);
    expect(quizRequests).not.toHaveBeenCalled();
  });

  it.each([
    ['disponible', availableQuiz()],
    ['descartado por cambios en las preguntas', quizChanged()],
  ])('con el quiz %s ofrece responderlo', async (_, state) => {
    withQuizState(state);
    renderWithProviders(<QuizCallToAction gameId={GAME_ID} />);

    const link = await screen.findByRole('link', { name: 'Responder el quiz' });

    expect(link).toHaveAttribute('href', `${GAME_PATH}/quiz`);
  });

  it('con el quiz en curso ofrece seguirlo', async () => {
    withQuizState(quizInProgress(2));
    renderWithProviders(<QuizCallToAction gameId={GAME_ID} />);

    const link = await screen.findByRole('link', { name: 'Seguir con el quiz' });

    expect(link).toHaveAttribute('href', `${GAME_PATH}/quiz`);
  });

  it('con el quiz aprobado avisa que está en espera de calificación', async () => {
    withQuizState(passedQuiz());
    renderWithProviders(<QuizCallToAction gameId={GAME_ID} />);

    expect(
      await screen.findByText('Quiz aprobado: en espera de calificación.'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  it('en cooldown lo manda a jugar y le dice desde cuándo puede volver', async () => {
    withQuizState(quizInCooldown());
    renderWithProviders(<QuizCallToAction gameId={GAME_ID} />);

    expect(
      await screen.findByText(new RegExp(`volvé el ${formatRetryAt(RETRY_AT)}`)),
    ).toBeInTheDocument();
    expect(screen.getByText(/Andá a terminar el juego/)).toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });
});
