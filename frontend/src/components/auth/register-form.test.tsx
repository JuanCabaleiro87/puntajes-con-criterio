import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { SESSION_QUERY_KEY } from '@/lib/auth/use-session';
import { renderWithProviders } from '@/test/render';
import { server } from '@/test/server';
import { RegisterForm } from './register-form';

const navigation = vi.hoisted(() => ({
  router: { push: vi.fn(), refresh: vi.fn() },
  searchParams: new URLSearchParams(),
}));
vi.mock('next/navigation', () => ({
  useRouter: () => navigation.router,
  useSearchParams: () => navigation.searchParams,
}));
const { router } = navigation;

const REGISTER_URL = '/api/auth/register';
// Al azar en cada corrida: no hay contraseñas fijas en el código.
const VALID_PASSWORD = crypto.randomUUID();

async function fillAndSubmit(username: string, password: string) {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText('Usuario'), username);
  await user.type(screen.getByLabelText('Contraseña'), password);
  await user.click(screen.getByRole('button', { name: 'Crear cuenta' }));
}

describe('RegisterForm', () => {
  beforeEach(() => {
    router.push.mockReset();
    router.refresh.mockReset();
    navigation.searchParams = new URLSearchParams();
  });

  it('muestra los errores de validación sin enviar nada a la API', async () => {
    const requests = vi.fn();
    server.use(http.post(REGISTER_URL, requests));
    renderWithProviders(<RegisterForm />);

    await fillAndSubmit('ab', 'corta');

    expect(await screen.findByText(/entre 3 y 20 caracteres/)).toBeInTheDocument();
    expect(screen.getByText(/entre 8 y 72 caracteres/)).toBeInTheDocument();
    expect(requests).not.toHaveBeenCalled();
  });

  it('rechaza caracteres que no sean letras, números o guión bajo', async () => {
    renderWithProviders(<RegisterForm />);

    await fillAndSubmit('juan perez', VALID_PASSWORD);

    expect(await screen.findByText(/letras, números y guión bajo/)).toBeInTheDocument();
  });

  it('si el usuario ya existe, muestra el error en el campo usuario', async () => {
    server.use(
      http.post(REGISTER_URL, () =>
        HttpResponse.json(
          { statusCode: 409, message: 'Ese nombre de usuario ya está en uso.' },
          { status: 409 },
        ),
      ),
    );
    renderWithProviders(<RegisterForm />);

    await fillAndSubmit('juan_99', VALID_PASSWORD);

    expect(await screen.findByText('Ese nombre de usuario ya está en uso.')).toBeInTheDocument();
    expect(screen.getByLabelText('Usuario')).toHaveAttribute('aria-invalid', 'true');
    expect(router.push).not.toHaveBeenCalled();
  });

  it('con datos válidos crea la cuenta y redirige a la página inicial', async () => {
    const sent = vi.fn();
    server.use(
      http.post(REGISTER_URL, async ({ request }) => {
        sent(await request.json());
        return HttpResponse.json(
          { id: '5107682c-aed7-4480-9df6-c93a846d1546', username: 'juan_99', role: 'USER' },
          { status: 201 },
        );
      }),
    );
    const { queryClient } = renderWithProviders(<RegisterForm />);

    await fillAndSubmit('juan_99', VALID_PASSWORD);

    await vi.waitFor(() => expect(router.push).toHaveBeenCalledWith('/'));
    expect(sent).toHaveBeenCalledWith({ username: 'juan_99', password: VALID_PASSWORD });
    // El encabezado se entera de la sesión nueva sin volver a pedirla.
    expect(queryClient.getQueryData(SESSION_QUERY_KEY)).toMatchObject({ username: 'juan_99' });
  });

  describe('con un destino de vuelta', () => {
    beforeEach(() => {
      server.use(
        http.post(REGISTER_URL, () =>
          HttpResponse.json(
            { id: '5107682c-aed7-4480-9df6-c93a846d1546', username: 'juan_99', role: 'USER' },
            { status: 201 },
          ),
        ),
      );
    });

    it('al crear la cuenta vuelve a la página de next', async () => {
      navigation.searchParams = new URLSearchParams({ next: '/juegos/5107682c' });
      renderWithProviders(<RegisterForm />);

      await fillAndSubmit('juan_99', VALID_PASSWORD);

      await vi.waitFor(() => expect(router.push).toHaveBeenCalledWith('/juegos/5107682c'));
    });

    it('ignora un next que apunta a otro sitio y va a la página inicial', async () => {
      navigation.searchParams = new URLSearchParams({ next: '//ejemplo.com' });
      renderWithProviders(<RegisterForm />);

      await fillAndSubmit('juan_99', VALID_PASSWORD);

      await vi.waitFor(() => expect(router.push).toHaveBeenCalledWith('/'));
    });
  });
});
