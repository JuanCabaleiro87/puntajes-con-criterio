import { screen, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { gameDetail } from '@/test/fixtures/games';
import { gameOptionsHandlers } from '@/test/fixtures/game-options';
import { fill, fillQuestion, type QuestionInput } from '@/test/forms';
import { renderWithProviders } from '@/test/render';
import { server } from '@/test/server';
import { CreateGameForm } from './create-game-form';

const navigation = vi.hoisted(() => ({ router: { push: vi.fn() } }));
vi.mock('next/navigation', () => ({ useRouter: () => navigation.router }));

const CREATE_URL = '/api/admin/games';

const questions: QuestionInput[] = [
  {
    text: '¿Quién es el protagonista?',
    options: ['Crono', 'Serge', 'Ryu', 'Cloud'],
    correctOption: 0,
  },
  {
    text: '¿Qué destruye el mundo?',
    options: ['Magus', 'Lavos', 'Kefka', 'Zeal'],
    correctOption: 1,
  },
  {
    text: '¿Quién es la inventora?',
    options: ['Marle', 'Ayla', 'Lucca', 'Schala'],
    correctOption: 2,
  },
];

async function fillGameData(user: UserEvent, { withPlatform = true } = {}) {
  await fill(user, screen.getByLabelText('Nombre'), 'Chrono Trigger');
  await fill(user, screen.getByLabelText('Año'), '1995');
  await fill(user, screen.getByLabelText('Descripción'), 'Viajes en el tiempo.');
  await fill(user, screen.getByLabelText('URL de la imagen'), 'https://example.com/chrono.jpg');
  await user.click(await screen.findByRole('checkbox', { name: 'RPG' }));
  if (withPlatform) await user.click(screen.getByRole('checkbox', { name: 'SNES' }));
}

async function fillQuestions(user: UserEvent) {
  for (const [index, question] of questions.entries()) {
    await fillQuestion(user, `Pregunta ${index + 1}`, question);
  }
}

describe('CreateGameForm', () => {
  beforeEach(() => {
    navigation.router.push.mockReset();
    server.use(...gameOptionsHandlers);
  });

  it('arranca con 3 preguntas y deja agregar más', async () => {
    renderWithProviders(<CreateGameForm />);
    const user = userEvent.setup();

    expect(await screen.findAllByRole('group', { name: /^Pregunta \d$/ })).toHaveLength(3);
    await user.click(screen.getByRole('button', { name: 'Agregar pregunta' }));

    expect(screen.getAllByRole('group', { name: /^Pregunta \d$/ })).toHaveLength(4);
  });

  it('solo deja quitar preguntas mientras queden más de 3', async () => {
    renderWithProviders(<CreateGameForm />);
    const user = userEvent.setup();
    await screen.findByRole('group', { name: 'Pregunta 1' });

    expect(screen.queryByRole('button', { name: /Quitar la pregunta/ })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Agregar pregunta' }));
    await user.click(screen.getByRole('button', { name: 'Quitar la pregunta 4' }));

    expect(screen.getAllByRole('group', { name: /^Pregunta \d$/ })).toHaveLength(3);
  });

  it('sin plataformas marca el error y no envía nada', async () => {
    const requests = vi.fn();
    server.use(http.post(CREATE_URL, requests));
    renderWithProviders(<CreateGameForm />);
    const user = userEvent.setup();

    await fillGameData(user, { withPlatform: false });
    await fillQuestions(user);
    await user.click(screen.getByRole('button', { name: 'Crear juego' }));

    expect(await screen.findByText('Elegí al menos una plataforma.')).toBeInTheDocument();
    expect(requests).not.toHaveBeenCalled();
  });

  it('con datos válidos crea el juego y vuelve al listado de administración', async () => {
    let body: unknown;
    server.use(
      http.post(CREATE_URL, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(gameDetail(), { status: 201 });
      }),
    );
    renderWithProviders(<CreateGameForm />);
    const user = userEvent.setup();

    await fillGameData(user);
    await fillQuestions(user);
    await user.click(screen.getByRole('button', { name: 'Crear juego' }));

    await vi.waitFor(() => expect(navigation.router.push).toHaveBeenCalledWith('/admin/juegos'));
    expect(body).toEqual({
      name: 'Chrono Trigger',
      year: 1995,
      description: 'Viajes en el tiempo.',
      imageUrl: 'https://example.com/chrono.jpg',
      genreIds: [3],
      platformIds: [6],
      questions,
    });
  });

  describe('después de crear un juego', () => {
    const createValidGame = async () => {
      server.use(
        http.post(CREATE_URL, () =>
          HttpResponse.json(gameDetail({ name: 'Chrono Trigger' }), { status: 201 }),
        ),
      );
      renderWithProviders(<CreateGameForm />);
      const user = userEvent.setup();
      await fillGameData(user);
      await fillQuestions(user);
      await user.click(screen.getByRole('button', { name: 'Crear juego' }));
      await vi.waitFor(() => expect(navigation.router.push).toHaveBeenCalled());
    };

    it('avisa que se creó con éxito', async () => {
      await createValidGame();

      expect(await screen.findByText('Juego creado')).toBeInTheDocument();
      expect(screen.getByText('Chrono Trigger ya está en el catálogo.')).toBeInTheDocument();
    });

    it('deja el formulario vacío para la próxima alta', async () => {
      await createValidGame();

      await vi.waitFor(() => expect(screen.getByLabelText('Nombre')).toHaveValue(''));
      expect(screen.getByLabelText('Año')).toHaveValue(null);
      expect(screen.getByLabelText('Descripción')).toHaveValue('');
      expect(screen.getByLabelText('URL de la imagen')).toHaveValue('');
      expect(screen.getByRole('checkbox', { name: 'RPG' })).not.toBeChecked();
      expect(screen.getByRole('checkbox', { name: 'SNES' })).not.toBeChecked();
      const questionBlocks = screen.getAllByRole('group', { name: /^Pregunta \d$/ });
      expect(questionBlocks).toHaveLength(3);
      for (const block of questionBlocks) {
        expect(within(block).getByLabelText('Pregunta')).toHaveValue('');
        expect(within(block).getByLabelText('Opción 1')).toHaveValue('');
        expect(
          within(block).getByRole('radio', { name: 'Opción 1 es la correcta' }),
        ).not.toBeChecked();
      }
    });
  });

  it('si ya existe un juego con ese nombre y año lo avisa', async () => {
    server.use(
      http.post(CREATE_URL, () =>
        HttpResponse.json(
          { statusCode: 409, message: 'Ya existe un juego con ese nombre y año.' },
          { status: 409 },
        ),
      ),
    );
    renderWithProviders(<CreateGameForm />);
    const user = userEvent.setup();

    await fillGameData(user);
    await fillQuestions(user);
    await user.click(screen.getByRole('button', { name: 'Crear juego' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Ya existe un juego con ese nombre y año.',
    );
    expect(navigation.router.push).not.toHaveBeenCalled();
  });
});
