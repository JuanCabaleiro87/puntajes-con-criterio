import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { MY_REVIEW_URL, myReview, REVIEW_TEXT } from '@/test/fixtures/reviews';
import { fill } from '@/test/forms';
import { renderWithProviders } from '@/test/render';
import { server } from '@/test/server';
import { ReviewForm } from './review-form';

const GAME_ID = '00000000-0000-4000-8000-000000000001';

/** Registra los textos que llegan al POST y responde con el estado dado. */
function captureReviews(status = 201) {
  const texts: string[] = [];
  server.use(
    http.post(MY_REVIEW_URL, async ({ request }) => {
      const { text } = (await request.json()) as { text: string };
      texts.push(text);
      return status === 201
        ? HttpResponse.json(myReview('PENDING', text), { status })
        : HttpResponse.json(
            { statusCode: status, message: 'Ya tenés una reseña para este juego.' },
            { status },
          );
    }),
  );
  return texts;
}

const textField = () => screen.getByRole('textbox', { name: 'Tu reseña' });
const submitButton = () => screen.getByRole('button', { name: 'Enviar reseña' });

describe('ReviewForm', () => {
  it('cuenta los caracteres sobre el máximo de 1000', async () => {
    const user = userEvent.setup();
    renderWithProviders(<ReviewForm gameId={GAME_ID} />);

    expect(screen.getByText('0 / 1000')).toBeInTheDocument();
    await fill(user, textField(), 'Hola mundo!');

    expect(screen.getByText('11 / 1000')).toBeInTheDocument();
  });

  it('un texto de menos de 10 caracteres muestra un error y no deja enviar', async () => {
    const user = userEvent.setup();
    const texts = captureReviews();
    renderWithProviders(<ReviewForm gameId={GAME_ID} />);

    await fill(user, textField(), 'Muy bueno');

    expect(
      await screen.findByText('La reseña tiene que tener entre 10 y 1000 caracteres.'),
    ).toBeInTheDocument();
    expect(submitButton()).toBeDisabled();
    expect(texts).toEqual([]);
  });

  it('se puede precargar con un texto', () => {
    renderWithProviders(<ReviewForm gameId={GAME_ID} initialText={REVIEW_TEXT} />);

    expect(textField()).toHaveValue(REVIEW_TEXT);
    expect(submitButton()).toBeEnabled();
  });

  it('envía el texto sin los espacios de los extremos', async () => {
    const user = userEvent.setup();
    const texts = captureReviews();
    renderWithProviders(<ReviewForm gameId={GAME_ID} />);

    await fill(user, textField(), `  ${REVIEW_TEXT}  `);
    await user.click(submitButton());

    await waitFor(() => expect(texts).toEqual([REVIEW_TEXT]));
  });

  it('un 409 avisa con un toast', async () => {
    const user = userEvent.setup();
    captureReviews(409);
    renderWithProviders(<ReviewForm gameId={GAME_ID} />);

    await fill(user, textField(), REVIEW_TEXT);
    await user.click(submitButton());

    expect(await screen.findByText('Ya tenías una reseña en camino')).toBeInTheDocument();
  });
});
