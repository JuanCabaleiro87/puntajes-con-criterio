import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { renderWithProviders } from '@/test/render';
import { server } from '@/test/server';
import { SiteHeader } from './site-header';

const router = vi.hoisted(() => ({ push: vi.fn(), refresh: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => router }));

const ME_URL = '/api/auth/me';

const signedInAs = (role: 'USER' | 'ADMIN') =>
  server.use(
    http.get(ME_URL, () =>
      HttpResponse.json({ id: '5107682c-aed7-4480-9df6-c93a846d1546', username: 'juan_99', role }),
    ),
  );

const signedOut = () =>
  server.use(
    http.get(ME_URL, () =>
      HttpResponse.json({ statusCode: 401, message: 'Unauthorized' }, { status: 401 }),
    ),
  );

describe('SiteHeader', () => {
  beforeEach(() => {
    router.push.mockReset();
    router.refresh.mockReset();
  });

  it('sin sesión muestra los links para ingresar y crear una cuenta', async () => {
    signedOut();
    renderWithProviders(<SiteHeader />);

    expect(await screen.findByRole('link', { name: 'Ingresar' })).toHaveAttribute(
      'href',
      '/ingresar',
    );
    expect(screen.getByRole('link', { name: 'Crear cuenta' })).toHaveAttribute('href', '/registro');
    expect(screen.queryByRole('button', { name: 'Salir' })).not.toBeInTheDocument();
  });

  it('con sesión muestra el usuario y el botón para salir', async () => {
    signedInAs('USER');
    renderWithProviders(<SiteHeader />);

    expect(await screen.findByText('juan_99')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Salir' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Ingresar' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Administración' })).not.toBeInTheDocument();
  });

  it('a un administrador le muestra el link de administración', async () => {
    signedInAs('ADMIN');
    renderWithProviders(<SiteHeader />);

    expect(await screen.findByRole('link', { name: 'Administración' })).toHaveAttribute(
      'href',
      '/admin',
    );
  });

  it('"Salir" cierra la sesión, vuelve a la página inicial y muestra los links de nuevo', async () => {
    const logout = vi.fn(() => new HttpResponse(null, { status: 204 }));
    signedInAs('USER');
    server.use(http.post('/api/auth/logout', logout));
    renderWithProviders(<SiteHeader />);

    await userEvent.click(await screen.findByRole('button', { name: 'Salir' }));

    expect(await screen.findByRole('link', { name: 'Ingresar' })).toBeInTheDocument();
    expect(logout).toHaveBeenCalledOnce();
    expect(router.push).toHaveBeenCalledWith('/');
  });
});
