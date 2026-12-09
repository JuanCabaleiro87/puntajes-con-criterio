import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import type { QuizAnswer, QuizState } from '@/lib/quiz/use-quiz';
import { formatRetryAt } from '@/lib/quiz/format-retry-at';
import { QUESTIONS_CHANGED_MESSAGE } from '@/lib/quiz/quiz-messages';
import { gameDetail } from '@/test/fixtures/games';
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
import { QuizRunner } from './quiz-runner';

const game = gameDetail({ name: 'Chrono Trigger' });
const GAME_URL = '/api/games/:id';
const QUIZ_URL = '/api/games/:gameId/quiz';
const ANSWERS_URL = '/api/games/:gameId/quiz/answers';

/**
 * Un backend de mentira: el GET devuelve `current`; empezar y cada respuesta toman el
 * siguiente estado de sus colas y lo dejan como actual.
 */
function fakeQuizApi(
  initial: QuizState,
  { onStart = [] as QuizState[], onAnswer = [] as QuizState[] } = {},
) {
  let current = initial;
  const answers: QuizAnswer[] = [];
  server.use(
    http.get(GAME_URL, () => HttpResponse.json(game)),
    http.get(QUIZ_URL, () => HttpResponse.json(current)),
    http.post(QUIZ_URL, () => {
      current = onStart.shift() ?? current;
      return HttpResponse.json(current);
    }),
    http.post(ANSWERS_URL, async ({ request }) => {
      answers.push((await request.json()) as QuizAnswer);
      current = onAnswer.shift() ?? current;
      return HttpResponse.json(current);
    }),
  );
  return { answers };
}

async function chooseAndAnswer(option: string) {
  const user = userEvent.setup();
  await user.click(await screen.findByRole('radio', { name: option }));
  await user.click(screen.getByRole('button', { name: 'Responder' }));
}

describe('QuizRunner', () => {
  it('antes de empezar explica las reglas y empieza con un botón', async () => {
    fakeQuizApi(availableQuiz(), { onStart: [quizInProgress(1)] });
    renderWithProviders(<QuizRunner gameId={game.id} />);

    expect(await screen.findByText(/3 preguntas/)).toBeInTheDocument();
    expect(screen.getByText(/7 días/)).toBeInTheDocument();
    await userEvent.setup().click(screen.getByRole('button', { name: 'Empezar el quiz' }));

    expect(await screen.findByRole('heading', { name: 'Pregunta 1 de 3' })).toBeInTheDocument();
  });

  it('muestra las preguntas de a una y, con las 3 correctas, el quiz aprobado', async () => {
    const { answers } = fakeQuizApi(quizInProgress(1), {
      onAnswer: [quizInProgress(2), quizInProgress(3), passedQuiz()],
    });
    renderWithProviders(<QuizRunner gameId={game.id} />);

    expect(await screen.findByRole('heading', { name: 'Pregunta 1 de 3' })).toBeInTheDocument();
    expect(screen.getByText('Pregunta número 1')).toBeInTheDocument();
    expect(screen.queryByText('Pregunta número 2')).not.toBeInTheDocument();
    await chooseAndAnswer('Opción B1');
    expect(await screen.findByRole('heading', { name: 'Pregunta 2 de 3' })).toBeInTheDocument();
    await chooseAndAnswer('Opción D2');
    expect(await screen.findByRole('heading', { name: 'Pregunta 3 de 3' })).toBeInTheDocument();
    await chooseAndAnswer('Opción A3');

    expect(
      await screen.findByText('Quiz aprobado: ya podés calificar el juego.'),
    ).toBeInTheDocument();
    expect(answers).toEqual([
      { position: 1, option: 1 },
      { position: 2, option: 3 },
      { position: 3, option: 0 },
    ]);
  });

  it('no deja responder sin elegir una opción', async () => {
    fakeQuizApi(quizInProgress(1));
    renderWithProviders(<QuizRunner gameId={game.id} />);

    expect(await screen.findByRole('button', { name: 'Responder' })).toBeDisabled();
  });

  it('una respuesta incorrecta muestra el cooldown con la fecha, sin la respuesta correcta', async () => {
    fakeQuizApi(quizInProgress(1), { onAnswer: [quizInCooldown()] });
    renderWithProviders(<QuizRunner gameId={game.id} />);

    await chooseAndAnswer('Opción C1');

    expect(
      await screen.findByText(new RegExp(`volvé el ${formatRetryAt(RETRY_AT)}`)),
    ).toBeInTheDocument();
    expect(screen.queryByRole('radio')).not.toBeInTheDocument();
    expect(screen.queryByText(/correcta/i)).not.toBeInTheDocument();
  });

  it('si cambiaron las preguntas avisa y deja empezar de nuevo', async () => {
    fakeQuizApi(quizInProgress(2), {
      onAnswer: [quizChanged()],
      onStart: [quizInProgress(1)],
    });
    renderWithProviders(<QuizRunner gameId={game.id} />);

    await chooseAndAnswer('Opción A2');
    expect(await screen.findByText(QUESTIONS_CHANGED_MESSAGE)).toBeInTheDocument();
    await userEvent.setup().click(screen.getByRole('button', { name: 'Empezar de nuevo' }));

    expect(await screen.findByRole('heading', { name: 'Pregunta 1 de 3' })).toBeInTheDocument();
  });

  it('al recargar a mitad del quiz retoma en la pregunta actual', async () => {
    fakeQuizApi(quizInProgress(2));
    renderWithProviders(<QuizRunner gameId={game.id} />);

    expect(await screen.findByRole('heading', { name: 'Pregunta 2 de 3' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Opción A2' })).toBeInTheDocument();
  });

  it('un juego que no existe muestra "no encontrado"', async () => {
    server.use(
      http.get(GAME_URL, () => HttpResponse.json({}, { status: 404 })),
      http.get(QUIZ_URL, () => HttpResponse.json({}, { status: 404 })),
    );
    renderWithProviders(<QuizRunner gameId={game.id} />);

    expect(
      await screen.findByRole('heading', { name: 'No encontramos ese juego' }),
    ).toBeInTheDocument();
  });

  it('si la respuesta ya no corresponde (409), avisa y recarga el estado', async () => {
    let current: QuizState = quizInProgress(1);
    server.use(
      http.get(GAME_URL, () => HttpResponse.json(game)),
      http.get(QUIZ_URL, () => HttpResponse.json(current)),
      http.post(ANSWERS_URL, () => {
        // Otra pestaña ya había respondido la pregunta 1.
        current = quizInProgress(2);
        return HttpResponse.json(
          { statusCode: 409, message: 'Esa no es la pregunta que te toca responder.' },
          { status: 409 },
        );
      }),
    );
    renderWithProviders(<QuizRunner gameId={game.id} />);

    await chooseAndAnswer('Opción A1');

    expect(await screen.findByText(/ya no era la pregunta actual/)).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByRole('heading', { name: 'Pregunta 2 de 3' })).toBeInTheDocument(),
    );
  });

  it('con el quiz ya aprobado muestra el aviso y el enlace para volver al juego', async () => {
    fakeQuizApi(passedQuiz());
    renderWithProviders(<QuizRunner gameId={game.id} />);

    expect(
      await screen.findByText('Quiz aprobado: ya podés calificar el juego.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Volver al juego' })).toHaveAttribute(
      'href',
      `/juegos/${game.id}`,
    );
  });
});
