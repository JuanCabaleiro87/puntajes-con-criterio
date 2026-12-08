import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { gameOptionsHandlers } from '@/test/fixtures/game-options';
import { gameDetail } from '@/test/fixtures/games';
import { fill } from '@/test/forms';
import { renderWithProviders } from '@/test/render';
import { server } from '@/test/server';
import { EditGameForm } from './edit-game-form';

const game = gameDetail({
  name: 'Chrono Trigger',
  year: 1995,
  description: 'Viajes en el tiempo.',
  imageUrl: 'https://example.com/chrono.jpg',
  genres: [{ id: 3, name: 'RPG' }],
  platforms: [
    { id: 1, name: 'PC' },
    { id: 6, name: 'SNES' },
  ],
});

describe('EditGameForm', () => {
  beforeEach(() => {
    server.use(
      ...gameOptionsHandlers,
      http.get('/api/games/:id', ({ params }) =>
        params.id === game.id
          ? HttpResponse.json(game)
          : HttpResponse.json({ message: 'No existe ese juego.' }, { status: 404 }),
      ),
    );
  });

  it('carga los datos actuales del juego', async () => {
    renderWithProviders(<EditGameForm id={game.id} />);

    expect(await screen.findByLabelText('Nombre')).toHaveValue('Chrono Trigger');
    expect(screen.getByLabelText('Año')).toHaveValue(1995);
    expect(screen.getByLabelText('Descripción')).toHaveValue('Viajes en el tiempo.');
    expect(screen.getByLabelText('URL de la imagen')).toHaveValue('https://example.com/chrono.jpg');
    expect(await screen.findByRole('checkbox', { name: 'RPG' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Acción' })).not.toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'PC' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'SNES' })).toBeChecked();
  });

  it('guarda los cambios y lo confirma', async () => {
    let body: unknown;
    server.use(
      http.put('/api/admin/games/:id', async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ ...game, description: 'Nueva descripción.' });
      }),
    );
    renderWithProviders(<EditGameForm id={game.id} />);
    const user = userEvent.setup();

    await fill(user, await screen.findByLabelText('Descripción'), 'Nueva descripción.');
    await user.click(await screen.findByRole('checkbox', { name: 'PC' }));
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Cambios guardados.');
    expect(body).toEqual({
      name: 'Chrono Trigger',
      year: 1995,
      description: 'Nueva descripción.',
      imageUrl: 'https://example.com/chrono.jpg',
      genreIds: [3],
      platformIds: [6],
    });
  });

  it('muestra el error del servidor', async () => {
    server.use(
      http.put('/api/admin/games/:id', () =>
        HttpResponse.json(
          { statusCode: 409, message: 'Ya existe un juego con ese nombre y año.' },
          { status: 409 },
        ),
      ),
    );
    renderWithProviders(<EditGameForm id={game.id} />);
    const user = userEvent.setup();

    await screen.findByRole('checkbox', { name: 'RPG' });
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Ya existe un juego con ese nombre y año.',
    );
  });

  it('avisa si el juego no existe', async () => {
    renderWithProviders(<EditGameForm id="otro" />);

    expect(await screen.findByText('No encontramos ese juego.')).toBeInTheDocument();
  });
});
