import { fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { renderWithProviders } from '@/test/render';
import { gamePage, gameSummary } from '@/test/fixtures/games';
import { server } from '@/test/server';
import { GameCatalog } from './game-catalog';

const navigation = vi.hoisted(() => ({
  router: { push: vi.fn() },
  searchParams: new URLSearchParams(),
}));
vi.mock('next/navigation', () => ({
  useRouter: () => navigation.router,
  useSearchParams: () => navigation.searchParams,
  usePathname: () => '/',
}));

const GAMES_URL = '/api/games';

/** Responde el listado y guarda los query params de cada request. */
function respondWithPage(page: ReturnType<typeof gamePage>) {
  const requests: URLSearchParams[] = [];
  server.use(
    http.get(GAMES_URL, ({ request }) => {
      requests.push(new URL(request.url).searchParams);
      return HttpResponse.json(page);
    }),
  );
  return requests;
}

describe('GameCatalog', () => {
  beforeEach(() => {
    navigation.router.push.mockReset();
    navigation.searchParams = new URLSearchParams();
  });

  it('muestra imagen, nombre, año y puntaje de cada juego', async () => {
    respondWithPage(gamePage([gameSummary({ name: 'Chrono Trigger', year: 1995 })]));
    renderWithProviders(<GameCatalog />);

    const card = (await screen.findByRole('heading', { name: 'Chrono Trigger' })).closest(
      'article',
    );
    if (!card) throw new Error('El juego no está dentro de un article.');
    expect(within(card).getByRole('img', { name: 'Chrono Trigger' })).toBeInTheDocument();
    expect(within(card).getByText('1995')).toBeInTheDocument();
    expect(within(card).getByText('Sin calificaciones todavía')).toBeInTheDocument();
  });

  it('muestra el promedio con la cantidad de calificaciones', async () => {
    respondWithPage(
      gamePage([gameSummary({ name: 'Celeste', averageScore: 72.33, ratingCount: 3 })]),
    );
    renderWithProviders(<GameCatalog />);

    const card = (await screen.findByRole('heading', { name: 'Celeste' })).closest('article');
    if (!card) throw new Error('El juego no está dentro de un article.');
    expect(within(card).getByText('72 / 100 · 3 calificaciones')).toBeInTheDocument();
  });

  it('enlaza cada juego a su página', async () => {
    const game = gameSummary({ name: 'Celeste' });
    respondWithPage(gamePage([game]));
    renderWithProviders(<GameCatalog />);

    expect(await screen.findByRole('link', { name: /Celeste/ })).toHaveAttribute(
      'href',
      `/juegos/${game.id}`,
    );
  });

  it('pide la página y el tamaño que dice la URL', async () => {
    navigation.searchParams = new URLSearchParams({ pagina: '3', porPagina: '50' });
    const requests = respondWithPage(
      gamePage([gameSummary()], { page: 3, pageSize: 50, total: 101 }),
    );
    renderWithProviders(<GameCatalog />);

    expect(await screen.findByText('Página 3 de 3')).toBeInTheDocument();
    expect(requests[0].get('page')).toBe('3');
    expect(requests[0].get('pageSize')).toBe('50');
  });

  it('ignora valores inválidos de la URL y usa los de por defecto', async () => {
    navigation.searchParams = new URLSearchParams({ pagina: '-2', porPagina: '15' });
    const requests = respondWithPage(gamePage([gameSummary()]));
    renderWithProviders(<GameCatalog />);

    await screen.findByText('Página 1 de 1');
    expect(requests[0].get('page')).toBe('1');
    expect(requests[0].get('pageSize')).toBe('20');
  });

  it('pasa a la página siguiente cambiando la URL', async () => {
    respondWithPage(gamePage([gameSummary()], { total: 45 }));
    renderWithProviders(<GameCatalog />);

    await userEvent.setup().click(await screen.findByRole('button', { name: 'Siguiente' }));

    expect(navigation.router.push).toHaveBeenCalledWith('/?pagina=2&porPagina=20');
  });

  it('en la primera página no deja ir hacia atrás, y en la última no deja avanzar', async () => {
    respondWithPage(gamePage([gameSummary()], { total: 5 }));
    renderWithProviders(<GameCatalog />);

    expect(await screen.findByRole('button', { name: 'Anterior' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Siguiente' })).toBeDisabled();
  });

  it('al elegir 50 por página vuelve a la página 1', async () => {
    navigation.searchParams = new URLSearchParams({ pagina: '2', porPagina: '20' });
    respondWithPage(gamePage([gameSummary()], { page: 2, total: 45 }));
    renderWithProviders(<GameCatalog />);
    const user = userEvent.setup();

    await user.click(await screen.findByRole('combobox', { name: 'Juegos por página' }));
    await user.click(await screen.findByRole('option', { name: '50' }));

    expect(navigation.router.push).toHaveBeenCalledWith('/?pagina=1&porPagina=50');
  });

  it('avisa si no hay juegos cargados', async () => {
    respondWithPage(gamePage([]));
    renderWithProviders(<GameCatalog />);

    expect(await screen.findByText(/Todavía no hay juegos cargados/)).toBeInTheDocument();
  });

  it('si la imagen no carga muestra el nombre en su lugar', async () => {
    respondWithPage(gamePage([gameSummary({ name: 'Doom' })]));
    renderWithProviders(<GameCatalog />);

    fireEvent.error(await screen.findByRole('img', { name: 'Doom' }));

    expect(screen.queryByRole('img', { name: 'Doom' })).not.toBeInTheDocument();
    expect(screen.getByLabelText('Doom (sin imagen)')).toBeInTheDocument();
  });

  it('si la API falla muestra un error', async () => {
    server.use(http.get(GAMES_URL, () => HttpResponse.json({}, { status: 500 })));
    renderWithProviders(<GameCatalog />);

    expect(await screen.findByRole('alert')).toHaveTextContent(/No pudimos cargar los juegos/);
  });
});
