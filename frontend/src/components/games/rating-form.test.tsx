import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { inReview, RATING_URL, rated } from '@/test/fixtures/rating';
import { fill } from '@/test/forms';
import { renderWithProviders } from '@/test/render';
import { server } from '@/test/server';
import { RatingForm } from './rating-form';

const GAME_ID = '00000000-0000-4000-8000-000000000001';

/** Registra los puntajes que llegan al POST y responde con la calificación registrada. */
function captureRatings(status = 201) {
  const scores: number[] = [];
  server.use(
    http.post(RATING_URL, async ({ request }) => {
      const { score } = (await request.json()) as { score: number };
      scores.push(score);
      return status === 201
        ? HttpResponse.json(rated(score), { status })
        : HttpResponse.json(
            { statusCode: status, message: 'Ya calificaste este juego.' },
            { status },
          );
    }),
  );
  return scores;
}

const scoreField = () => screen.getByRole('spinbutton', { name: 'Puntaje' });
// Base UI oculta el thumb hasta medir su posición, y jsdom no mide: por eso `hidden: true`,
// y sin nombre, porque a un elemento oculto no se le calcula el nombre accesible. Es el único.
const slider = () => screen.getByRole('slider', { hidden: true });

describe('RatingForm', () => {
  it('arranca en 50, con su texto descriptivo', () => {
    renderWithProviders(<RatingForm gameId={GAME_ID} />);

    expect(scoreField()).toHaveValue(50);
    expect(slider()).toHaveAttribute('aria-valuenow', '50');
    expect(slider()).toHaveAttribute('aria-label', 'Puntaje');
    expect(screen.getByText('Jugable')).toBeInTheDocument();
  });

  it('escribir el número mueve el slider y cambia el texto', async () => {
    const user = userEvent.setup();
    renderWithProviders(<RatingForm gameId={GAME_ID} />);

    await fill(user, scoreField(), '20');

    expect(slider()).toHaveAttribute('aria-valuenow', '20');
    expect(screen.getByText('Injugable')).toBeInTheDocument();
  });

  it('mover el slider cambia el número y el texto', async () => {
    const user = userEvent.setup();
    renderWithProviders(<RatingForm gameId={GAME_ID} />);

    slider().focus();
    await user.keyboard('{End}');

    expect(scoreField()).toHaveValue(100);
    expect(screen.getByText('Revolucionó la industria')).toBeInTheDocument();
  });

  it('un valor fuera de rango muestra un error y no deja enviar', async () => {
    const user = userEvent.setup();
    renderWithProviders(<RatingForm gameId={GAME_ID} />);

    await fill(user, scoreField(), '120');

    expect(screen.getByText('El puntaje va de 1 a 100, sin decimales.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Calificar' })).toBeDisabled();
  });

  it('pide confirmación, y al cancelar no envía nada', async () => {
    const user = userEvent.setup();
    const scores = captureRatings();
    renderWithProviders(<RatingForm gameId={GAME_ID} />);
    await fill(user, scoreField(), '85');

    await user.click(screen.getByRole('button', { name: 'Calificar' }));
    expect(await screen.findByRole('alertdialog', { name: '¿Le das 85?' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Pensarlo mejor' }));

    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());
    expect(scores).toEqual([]);
    expect(scoreField()).toHaveValue(85);
  });

  it('al confirmar envía el puntaje', async () => {
    const user = userEvent.setup();
    const scores = captureRatings();
    renderWithProviders(<RatingForm gameId={GAME_ID} />);
    await fill(user, scoreField(), '85');

    await user.click(screen.getByRole('button', { name: 'Calificar' }));
    await user.click(await screen.findByRole('button', { name: 'Calificar con 85' }));

    await waitFor(() => expect(scores).toEqual([85]));
  });

  it('si ya había calificado, lo avisa', async () => {
    const user = userEvent.setup();
    captureRatings(409);
    renderWithProviders(<RatingForm gameId={GAME_ID} />);

    await user.click(screen.getByRole('button', { name: 'Calificar' }));
    await user.click(await screen.findByRole('button', { name: 'Calificar con 50' }));

    expect(await screen.findByText('Ya habías calificado este juego')).toBeInTheDocument();
  });

  describe('con un puntaje atípico', () => {
    /** 5 calificaciones con promedio 82: más de 20 puntos de distancia es atípico. */
    const OTHERS = { average: 82, count: 5 };
    const JUSTIFICATION = 'Se cuelga cada dos por tres y perdí la partida entera.';
    const justificationField = () => screen.queryByRole('textbox', { name: 'Justificación' });

    /** Registra los cuerpos que llegan al POST y responde con el estado y el cuerpo dados. */
    function captureBodies(status = 201, body?: object) {
      const bodies: object[] = [];
      server.use(
        http.post(RATING_URL, async ({ request }) => {
          const sent = (await request.json()) as { score: number };
          bodies.push(sent);
          return HttpResponse.json(body ?? inReview(sent.score), { status });
        }),
      );
      return bodies;
    }

    it('pide la justificación con un mensaje que menciona el promedio', async () => {
      const user = userEvent.setup();
      renderWithProviders(<RatingForm gameId={GAME_ID} others={OTHERS} />);

      await fill(user, scoreField(), '15');

      expect(screen.getByText(/el promedio está en 82/i)).toBeInTheDocument();
      expect(justificationField()).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Calificar' })).toBeDisabled();
    });

    it('una justificación corta muestra un error y no deja enviar', async () => {
      const user = userEvent.setup();
      renderWithProviders(<RatingForm gameId={GAME_ID} others={OTHERS} />);
      await fill(user, scoreField(), '15');

      await fill(user, justificationField()!, 'Malo');

      expect(
        await screen.findByText('La justificación tiene que tener entre 10 y 500 caracteres.'),
      ).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Calificar' })).toBeDisabled();
    });

    it('un puntaje cercano al promedio no la pide', async () => {
      const user = userEvent.setup();
      renderWithProviders(<RatingForm gameId={GAME_ID} others={OTHERS} />);

      await fill(user, scoreField(), '75');

      expect(justificationField()).not.toBeInTheDocument();
    });

    it('con menos de 5 calificaciones nunca la pide', async () => {
      const user = userEvent.setup();
      renderWithProviders(<RatingForm gameId={GAME_ID} others={{ average: 82, count: 4 }} />);

      await fill(user, scoreField(), '1');

      expect(justificationField()).not.toBeInTheDocument();
    });

    it('la confirmación avisa que va a revisión, y el envío manda la justificación', async () => {
      const user = userEvent.setup();
      const bodies = captureBodies();
      renderWithProviders(<RatingForm gameId={GAME_ID} others={OTHERS} />);
      await fill(user, scoreField(), '15');
      await fill(user, justificationField()!, `  ${JUSTIFICATION}  `);

      await user.click(screen.getByRole('button', { name: 'Calificar' }));
      const dialog = await screen.findByRole('alertdialog', { name: '¿Le das 15?' });
      expect(dialog).toHaveTextContent(/va a revisión/i);
      await user.click(screen.getByRole('button', { name: 'Calificar con 15' }));

      await waitFor(() => expect(bodies).toEqual([{ score: 15, justification: JUSTIFICATION }]));
    });

    it('si el servidor pide la justificación, muestra el campo y lo avisa', async () => {
      const user = userEvent.setup();
      const message = 'Le das 50 y el promedio está en 85: contanos por qué.';
      captureBodies(422, { statusCode: 422, message });
      // Con el promedio que conoce el formulario, 50 no es atípico: lo decide el servidor.
      renderWithProviders(<RatingForm gameId={GAME_ID} others={{ average: 60, count: 5 }} />);

      await user.click(screen.getByRole('button', { name: 'Calificar' }));
      await user.click(await screen.findByRole('button', { name: 'Calificar con 50' }));

      expect(await screen.findByText(message)).toBeInTheDocument();
      expect(justificationField()).toBeInTheDocument();
    });
  });
});
