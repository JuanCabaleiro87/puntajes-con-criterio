import { screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { gamePage, gameSummary } from '@/test/fixtures/games';
import { renderWithProviders } from '@/test/render';
import { server } from '@/test/server';
import Home from './page';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

describe('Página inicial', () => {
  it('muestra el nombre del proyecto y el catálogo de juegos', async () => {
    server.use(
      http.get('/api/games', () => HttpResponse.json(gamePage([gameSummary({ name: 'Tetris' })]))),
    );
    renderWithProviders(<Home />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Puntajes con criterio' }),
    ).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Tetris' })).toBeInTheDocument();
  });
});
