import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import type { QuizState } from '@/lib/quiz/use-quiz';
import type { MyReview } from '@/lib/reviews/use-reviews';
import { formatRetryAt } from '@/lib/quiz/format-retry-at';
import {
  availableQuiz,
  passedQuiz,
  quizChanged,
  quizInCooldown,
  quizInProgress,
  RETRY_AT,
} from '@/test/fixtures/quiz';
import {
  inReview,
  myRatingHandler,
  notRated,
  RATING_REJECTION_REASON,
  RATING_URL,
  rated,
  rejected,
} from '@/test/fixtures/rating';
import {
  MY_REVIEW_URL,
  myReview,
  myReviewHandler,
  noReview,
  REJECTION_REASON,
  REVIEW_TEXT,
} from '@/test/fixtures/reviews';
import { fill } from '@/test/forms';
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

const INVITATION =
  'Si querés, podés dejar una reseña, que quedará pendiente hasta que la apruebe un admin.';
const PENDING = 'Tu reseña está esperando que un admin la lea.';

/** Un usuario que ya calificó con 85, con la reseña dada. */
function ratedWith(review: MyReview) {
  server.use(sessionHandler('USER'), myRatingHandler(rated(85)), myReviewHandler(review));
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
      myReviewHandler(noReview()),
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
    server.use(
      http.post(RATING_URL, () => HttpResponse.json(rated(50), { status: 201 })),
      myReviewHandler(noReview()),
    );
    renderWithProviders(<RatingSection gameId={GAME_ID} />);

    await user.click(await screen.findByRole('button', { name: 'Calificar' }));
    await user.click(await screen.findByRole('button', { name: 'Calificar con 50' }));

    expect(
      await screen.findByText('Ya calificaste este juego: le diste 50 · Jugable'),
    ).toBeInTheDocument();
    expect(await screen.findByText(INVITATION)).toBeInTheDocument();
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

  describe('la reseña propia', () => {
    it('sin reseña invita a escribirla, con el formulario vacío', async () => {
      ratedWith(noReview());
      renderWithProviders(<RatingSection gameId={GAME_ID} />);

      expect(await screen.findByText(INVITATION)).toBeInTheDocument();
      expect(screen.getByRole('textbox', { name: 'Tu reseña' })).toHaveValue('');
    });

    it('pendiente avisa que espera a un admin, sin formulario', async () => {
      ratedWith(myReview('PENDING'));
      renderWithProviders(<RatingSection gameId={GAME_ID} />);

      expect(await screen.findByText(PENDING)).toBeInTheDocument();
      expect(screen.queryByRole('textbox', { name: 'Tu reseña' })).not.toBeInTheDocument();
    });

    it('aprobada avisa que está publicada', async () => {
      ratedWith(myReview('APPROVED'));
      renderWithProviders(<RatingSection gameId={GAME_ID} />);

      expect(await screen.findByText('Tu reseña está publicada.')).toBeInTheDocument();
      expect(screen.queryByRole('textbox', { name: 'Tu reseña' })).not.toBeInTheDocument();
    });

    it('rechazada muestra el motivo en un modal y el formulario precargado', async () => {
      const user = userEvent.setup();
      ratedWith(myReview('REJECTED'));
      renderWithProviders(<RatingSection gameId={GAME_ID} />);

      expect(await screen.findByText(/Un admin rechazó tu reseña/)).toBeInTheDocument();
      expect(screen.getByRole('textbox', { name: 'Tu reseña' })).toHaveValue(REVIEW_TEXT);

      await user.click(screen.getByRole('button', { name: 'Ver motivo' }));
      const dialog = await screen.findByRole('alertdialog');
      expect(within(dialog).getByText(REJECTION_REASON)).toBeInTheDocument();

      await user.click(within(dialog).getByRole('button', { name: 'Cerrar' }));
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    });

    it('al enviarla pasa a pendiente sin recargar', async () => {
      const user = userEvent.setup();
      ratedWith(noReview());
      server.use(
        http.post(MY_REVIEW_URL, () => HttpResponse.json(myReview('PENDING'), { status: 201 })),
      );
      renderWithProviders(<RatingSection gameId={GAME_ID} />);

      await fill(user, await screen.findByRole('textbox', { name: 'Tu reseña' }), REVIEW_TEXT);
      await user.click(screen.getByRole('button', { name: 'Enviar reseña' }));

      expect(await screen.findByText(PENDING)).toBeInTheDocument();
      expect(screen.queryByRole('textbox', { name: 'Tu reseña' })).not.toBeInTheDocument();
    });
  });

  describe('una calificación atípica', () => {
    it('en revisión muestra el puntaje con la aclaración, sin la reseña', async () => {
      const reviewRequests = vi.fn();
      server.use(
        sessionHandler('USER'),
        myRatingHandler(inReview(15)),
        http.get(MY_REVIEW_URL, reviewRequests),
      );
      renderWithProviders(<RatingSection gameId={GAME_ID} />);

      expect(
        await screen.findByText('Ya calificaste este juego: le diste 15 · Injugable (en revisión)'),
      ).toBeInTheDocument();
      expect(screen.getByText(/un admin tiene que aprobarla/i)).toBeInTheDocument();
      expect(screen.getByRole('link', { name: 'Volver al catálogo' })).toBeInTheDocument();
      expect(reviewRequests).not.toHaveBeenCalled();
    });

    it('rechazada muestra el motivo en un modal y el formulario para calificar de nuevo', async () => {
      const user = userEvent.setup();
      const quizRequests = vi.fn();
      server.use(
        sessionHandler('USER'),
        myRatingHandler(rejected(15)),
        http.get(QUIZ_URL, quizRequests),
      );
      renderWithProviders(<RatingSection gameId={GAME_ID} />);

      expect(await screen.findByText(/Un admin rechazó tu calificación de 15/)).toBeInTheDocument();
      expect(screen.getByRole('spinbutton', { name: 'Puntaje' })).toHaveValue(50);
      expect(quizRequests).not.toHaveBeenCalled();

      await user.click(screen.getByRole('button', { name: 'Ver motivo' }));
      const dialog = await screen.findByRole('alertdialog');
      expect(within(dialog).getByText(RATING_REJECTION_REASON)).toBeInTheDocument();
    });

    it('al calificar con un puntaje atípico pasa a "en revisión" sin recargar', async () => {
      const user = userEvent.setup();
      withQuizState(passedQuiz());
      server.use(http.post(RATING_URL, () => HttpResponse.json(inReview(15), { status: 201 })));
      renderWithProviders(<RatingSection gameId={GAME_ID} others={{ average: 82, count: 5 }} />);

      await fill(user, await screen.findByRole('spinbutton', { name: 'Puntaje' }), '15');
      await fill(
        user,
        screen.getByRole('textbox', { name: 'Justificación' }),
        'Se cuelga cada dos por tres y perdí la partida entera.',
      );
      await user.click(screen.getByRole('button', { name: 'Calificar' }));
      await user.click(await screen.findByRole('button', { name: 'Calificar con 15' }));

      expect(
        await screen.findByText('Ya calificaste este juego: le diste 15 · Injugable (en revisión)'),
      ).toBeInTheDocument();
    });
  });
});
