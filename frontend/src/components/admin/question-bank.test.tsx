import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { fillQuestion, type QuestionInput } from '@/test/forms';
import { renderWithProviders } from '@/test/render';
import { server } from '@/test/server';
import { QuestionBank } from './question-bank';

const GAME_ID = '5107682c-aed7-4480-9df6-c93a846d1546';
const QUESTIONS_URL = `/api/admin/games/${GAME_ID}/questions`;

interface Question extends QuestionInput {
  id: string;
}

const initialQuestions = (): Question[] => [
  {
    id: 'q1',
    text: '¿Quién es el protagonista?',
    options: ['Crono', 'Serge', 'Ryu', 'Cloud'],
    correctOption: 0,
  },
  {
    id: 'q2',
    text: '¿Qué destruye el mundo?',
    options: ['Magus', 'Lavos', 'Kefka', 'Zeal'],
    correctOption: 1,
  },
  {
    id: 'q3',
    text: '¿Quién es la inventora?',
    options: ['Marle', 'Ayla', 'Lucca', 'Schala'],
    correctOption: 2,
  },
];

/** Un backend en memoria para el banco de preguntas, que respeta el mínimo de 3. */
function fakeQuestionBank(questions = initialQuestions()) {
  const requests: { method: string; body?: unknown }[] = [];
  server.use(
    http.get(QUESTIONS_URL, () => HttpResponse.json(questions)),
    http.post(QUESTIONS_URL, async ({ request }) => {
      const body = (await request.json()) as QuestionInput;
      requests.push({ method: 'POST', body });
      const created = { id: `q${questions.length + 1}`, ...body };
      questions.push(created);
      return HttpResponse.json(created, { status: 201 });
    }),
    http.put(`${QUESTIONS_URL}/:questionId`, async ({ params, request }) => {
      const body = (await request.json()) as QuestionInput;
      requests.push({ method: 'PUT', body });
      const index = questions.findIndex(({ id }) => id === params.questionId);
      questions[index] = { id: String(params.questionId), ...body };
      return HttpResponse.json(questions[index]);
    }),
    http.delete(`${QUESTIONS_URL}/:questionId`, ({ params }) => {
      requests.push({ method: 'DELETE' });
      if (questions.length <= 3) {
        return HttpResponse.json(
          { statusCode: 409, message: 'Un juego necesita al menos 3 preguntas.' },
          { status: 409 },
        );
      }
      questions.splice(
        questions.findIndex(({ id }) => id === params.questionId),
        1,
      );
      return new HttpResponse(null, { status: 204 });
    }),
  );
  return { requests };
}

const questionItem = async (text: string) => {
  const item = (await screen.findByText(text)).closest('li[data-question]');
  if (!(item instanceof HTMLElement)) throw new Error(`No está la pregunta "${text}".`);
  return within(item);
};

describe('QuestionBank', () => {
  it('lista las preguntas y marca la opción correcta de cada una', async () => {
    fakeQuestionBank();
    renderWithProviders(<QuestionBank gameId={GAME_ID} />);

    const first = await questionItem('¿Quién es el protagonista?');
    expect(first.getByText('Crono').closest('li')).toHaveTextContent('Correcta');
    expect(first.getByText('Serge').closest('li')).not.toHaveTextContent('Correcta');
    expect(screen.getAllByText('Correcta')).toHaveLength(3);
  });

  it('agrega una pregunta', async () => {
    const { requests } = fakeQuestionBank();
    renderWithProviders(<QuestionBank gameId={GAME_ID} />);
    const user = userEvent.setup();
    const question: QuestionInput = {
      text: '¿Cuál es el verdadero nombre de Frog?',
      options: ['Cyrus', 'Glenn', 'Dalton', 'Janus'],
      correctOption: 1,
    };

    await user.click(await screen.findByRole('button', { name: 'Agregar pregunta' }));
    await fillQuestion(user, 'Nueva pregunta', question);
    await user.click(screen.getByRole('button', { name: 'Guardar pregunta' }));

    expect(await screen.findByText(question.text)).toBeInTheDocument();
    expect(requests).toEqual([{ method: 'POST', body: question }]);
    expect(screen.queryByRole('group', { name: 'Nueva pregunta' })).not.toBeInTheDocument();
  });

  it('edita una pregunta y cambia la opción correcta', async () => {
    const { requests } = fakeQuestionBank();
    renderWithProviders(<QuestionBank gameId={GAME_ID} />);
    const user = userEvent.setup();

    await user.click(
      (await questionItem('¿Qué destruye el mundo?')).getByRole('button', { name: 'Editar' }),
    );
    const editor = within(screen.getByRole('group', { name: 'Editar pregunta' }));
    expect(editor.getByLabelText('Pregunta')).toHaveValue('¿Qué destruye el mundo?');
    expect(editor.getByRole('radio', { name: 'Opción 2 es la correcta' })).toBeChecked();
    await user.click(editor.getByRole('radio', { name: 'Opción 4 es la correcta' }));
    await user.click(screen.getByRole('button', { name: 'Guardar pregunta' }));

    await vi.waitFor(() =>
      expect(requests).toEqual([
        {
          method: 'PUT',
          body: {
            text: '¿Qué destruye el mundo?',
            options: ['Magus', 'Lavos', 'Kefka', 'Zeal'],
            correctOption: 3,
          },
        },
      ]),
    );
    const edited = await questionItem('¿Qué destruye el mundo?');
    expect(edited.getByText('Zeal').closest('li')).toHaveTextContent('Correcta');
  });

  it('valida la pregunta antes de guardarla', async () => {
    const { requests } = fakeQuestionBank();
    renderWithProviders(<QuestionBank gameId={GAME_ID} />);
    const user = userEvent.setup();

    await user.click(await screen.findByRole('button', { name: 'Agregar pregunta' }));
    await user.click(screen.getByRole('button', { name: 'Guardar pregunta' }));

    expect(await screen.findByText('Escribí la pregunta.')).toBeInTheDocument();
    expect(requests).toEqual([]);
  });

  it('pide confirmación para borrar y avisa si el juego quedaría con menos de 3', async () => {
    const { requests } = fakeQuestionBank();
    renderWithProviders(<QuestionBank gameId={GAME_ID} />);
    const user = userEvent.setup();

    await user.click(
      (await questionItem('¿Quién es la inventora?')).getByRole('button', { name: 'Borrar' }),
    );
    const dialog = within(await screen.findByRole('alertdialog'));
    await user.click(dialog.getByRole('button', { name: 'Borrar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Un juego necesita al menos 3 preguntas.',
    );
    expect(requests).toEqual([{ method: 'DELETE' }]);
    expect(screen.getByText('¿Quién es la inventora?')).toBeInTheDocument();
  });

  it('con más de 3 preguntas borra la elegida', async () => {
    fakeQuestionBank([
      ...initialQuestions(),
      {
        id: 'q4',
        text: '¿Quién es Frog?',
        options: ['Glenn', 'Cyrus', 'Dalton', 'Janus'],
        correctOption: 0,
      },
    ]);
    renderWithProviders(<QuestionBank gameId={GAME_ID} />);
    const user = userEvent.setup();

    await user.click(
      (await questionItem('¿Quién es Frog?')).getByRole('button', { name: 'Borrar' }),
    );
    await user.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Borrar' }),
    );

    await vi.waitFor(() => expect(screen.queryByText('¿Quién es Frog?')).not.toBeInTheDocument());
  });
});
