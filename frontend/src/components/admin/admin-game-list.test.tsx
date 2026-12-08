import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { gamePage, gameSummary } from '@/test/fixtures/games';
import { renderWithProviders } from '@/test/render';
import { server } from '@/test/server';
import { AdminGameList } from './admin-game-list';

const doom = gameSummary({ name: 'Doom', year: 1993 });
const celeste = gameSummary({ name: 'Celeste', year: 2018 });

/** El backend simulado: el listado refleja las bajas que se hagan durante el test. */
function fakeCatalog() {
  let games = [celeste, doom];
  const deleted: string[] = [];
  server.use(
    http.get('/api/games', () => HttpResponse.json(gamePage(games))),
    http.delete('/api/admin/games/:id', ({ params }) => {
      deleted.push(String(params.id));
      games = games.filter(({ id }) => id !== params.id);
      return new HttpResponse(null, { status: 204 });
    }),
  );
  return { deleted };
}

const rowOf = async (name: string) => {
  const cell = await screen.findByRole('cell', { name });
  const row = cell.closest('tr');
  if (!row) throw new Error(`No hay fila para ${name}.`);
  return within(row);
};

describe('AdminGameList', () => {
  it('lista los juegos con su año, un link para editar y la opción de dar de baja', async () => {
    fakeCatalog();
    renderWithProviders(<AdminGameList />);

    const row = await rowOf('Doom');
    expect(row.getByRole('cell', { name: '1993' })).toBeInTheDocument();
    expect(row.getByRole('link', { name: 'Editar' })).toHaveAttribute(
      'href',
      `/admin/juegos/${doom.id}`,
    );
    expect(row.getByRole('button', { name: 'Dar de baja' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Nuevo juego' })).toHaveAttribute(
      'href',
      '/admin/juegos/nuevo',
    );
  });

  it('pide confirmación y, al confirmar, saca el juego del listado', async () => {
    const { deleted } = fakeCatalog();
    renderWithProviders(<AdminGameList />);
    const user = userEvent.setup();

    await user.click((await rowOf('Doom')).getByRole('button', { name: 'Dar de baja' }));
    const dialog = within(await screen.findByRole('alertdialog'));
    expect(dialog.getByText(/Doom/)).toBeInTheDocument();
    await user.click(dialog.getByRole('button', { name: 'Dar de baja' }));

    await vi.waitFor(() =>
      expect(screen.queryByRole('cell', { name: 'Doom' })).not.toBeInTheDocument(),
    );
    expect(deleted).toEqual([doom.id]);
    expect(screen.getByRole('cell', { name: 'Celeste' })).toBeInTheDocument();
  });

  it('si se cancela no da de baja nada', async () => {
    const { deleted } = fakeCatalog();
    renderWithProviders(<AdminGameList />);
    const user = userEvent.setup();

    await user.click((await rowOf('Doom')).getByRole('button', { name: 'Dar de baja' }));
    await user.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Cancelar' }),
    );

    expect(deleted).toEqual([]);
    expect(screen.getByRole('cell', { name: 'Doom' })).toBeInTheDocument();
  });

  it('avisa si todavía no hay juegos', async () => {
    server.use(http.get('/api/games', () => HttpResponse.json(gamePage([]))));
    renderWithProviders(<AdminGameList />);

    expect(await screen.findByText(/Todavía no cargaste ningún juego/)).toBeInTheDocument();
  });
});
