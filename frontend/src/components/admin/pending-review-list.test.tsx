import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import type { PendingReview } from '@/lib/reviews/use-reviews';
import {
  APPROVE_REVIEW_URL,
  PENDING_REVIEWS_URL,
  pendingReview,
  pendingReviewsHandler,
  REJECT_REVIEW_URL,
} from '@/test/fixtures/reviews';
import { fill } from '@/test/forms';
import { renderWithProviders } from '@/test/render';
import { server } from '@/test/server';
import { PendingReviewList } from './pending-review-list';

const REASON = 'Cuenta el final sin avisar que tiene spoilers.';

interface Decision {
  id: string;
  action: 'approve' | 'reject';
  reason?: string;
}

/**
 * Un servidor con las pendientes dadas: decidir una la saca del listado. Con `conflict`, las
 * decisiones responden 409, como si otro admin las hubiera decidido antes (y también la saca).
 */
function moderationServer(reviews: PendingReview[], { conflict = false } = {}) {
  let pending = [...reviews];
  const decisions: Decision[] = [];
  const decide = (action: Decision['action']) =>
    http.post(action === 'approve' ? APPROVE_REVIEW_URL : REJECT_REVIEW_URL, async (info) => {
      const id = String(info.params.id);
      const body =
        action === 'reject' ? ((await info.request.json()) as { reason: string }) : undefined;
      decisions.push({ id, action, reason: body?.reason });
      pending = pending.filter((review) => review.id !== id);
      if (conflict) {
        return HttpResponse.json(
          { statusCode: 409, message: 'Esa reseña ya fue decidida.' },
          { status: 409 },
        );
      }
      return HttpResponse.json({ status: action === 'approve' ? 'APPROVED' : 'REJECTED' });
    });
  server.use(
    http.get(PENDING_REVIEWS_URL, () =>
      HttpResponse.json({ items: pending, total: pending.length, page: 1, pageSize: 20 }),
    ),
    decide('approve'),
    decide('reject'),
  );
  return decisions;
}

const reviewItem = async (author: string) => {
  const list = await screen.findByRole('list', { name: 'Reseñas pendientes' });
  const item = within(list)
    .getAllByRole('listitem')
    .find((li) => within(li).queryByText(author));
  if (!item) throw new Error(`No está la reseña de ${author}`);
  return item;
};

describe('PendingReviewList', () => {
  it('muestra el juego enlazado, el autor, el puntaje con su texto, la fecha y la reseña', async () => {
    const review = pendingReview(1, {
      game: { id: '11111111-1111-4111-8111-111111111111', name: 'Celeste' },
      username: 'jugador',
      score: 85,
      text: 'Un plataformas exigente y con mucho corazón.',
      createdAt: '2026-12-08T15:00:00.000Z',
    });
    server.use(pendingReviewsHandler([review]));
    renderWithProviders(<PendingReviewList />);

    const item = within(await reviewItem('jugador'));
    expect(item.getByRole('link', { name: 'Celeste' })).toHaveAttribute(
      'href',
      `/juegos/${review.game.id}`,
    );
    expect(item.getByText('85 · ¡Juegazo!')).toBeInTheDocument();
    expect(item.getByText('8 de diciembre de 2026')).toBeInTheDocument();
    expect(item.getByText('Un plataformas exigente y con mucho corazón.')).toBeInTheDocument();
  });

  it('aprobar pide confirmación y la reseña desaparece', async () => {
    const user = userEvent.setup();
    const review = pendingReview(1, { username: 'jugador' });
    const decisions = moderationServer([review]);
    renderWithProviders(<PendingReviewList />);

    await user.click(within(await reviewItem('jugador')).getByRole('button', { name: 'Aprobar' }));
    expect(decisions).toEqual([]);
    const dialog = within(await screen.findByRole('alertdialog'));
    await user.click(dialog.getByRole('button', { name: 'Aprobar' }));

    await waitFor(() => expect(decisions).toEqual([{ id: review.id, action: 'approve' }]));
    expect(await screen.findByText(/No hay reseñas pendientes/)).toBeInTheDocument();
  });

  it('rechazar exige un motivo válido y lo manda', async () => {
    const user = userEvent.setup();
    const review = pendingReview(1, { username: 'jugador' });
    const decisions = moderationServer([review]);
    renderWithProviders(<PendingReviewList />);

    await user.click(within(await reviewItem('jugador')).getByRole('button', { name: 'Rechazar' }));
    const dialog = within(await screen.findByRole('alertdialog'));
    const confirm = dialog.getByRole('button', { name: 'Rechazar reseña' });
    expect(confirm).toBeDisabled();

    await fill(user, dialog.getByRole('textbox', { name: 'Motivo del rechazo' }), 'Spoilers');
    expect(confirm).toBeDisabled();
    expect(
      await dialog.findByText('El motivo tiene que tener entre 10 y 500 caracteres.'),
    ).toBeInTheDocument();

    await fill(user, dialog.getByRole('textbox', { name: 'Motivo del rechazo' }), REASON);
    await user.click(confirm);

    await waitFor(() =>
      expect(decisions).toEqual([{ id: review.id, action: 'reject', reason: REASON }]),
    );
    expect(await screen.findByText(/No hay reseñas pendientes/)).toBeInTheDocument();
  });

  it('las propias no se pueden decidir', async () => {
    server.use(pendingReviewsHandler([pendingReview(1, { username: 'admin', mine: true })]));
    renderWithProviders(<PendingReviewList />);

    const item = within(await reviewItem('admin'));
    expect(item.getByText('La tiene que revisar otro admin.')).toBeInTheDocument();
    expect(item.queryByRole('button', { name: 'Aprobar' })).not.toBeInTheDocument();
    expect(item.queryByRole('button', { name: 'Rechazar' })).not.toBeInTheDocument();
  });

  it('si otro admin la decidió primero avisa y recarga el listado', async () => {
    const user = userEvent.setup();
    moderationServer([pendingReview(1, { username: 'jugador' })], { conflict: true });
    renderWithProviders(<PendingReviewList />);

    await user.click(within(await reviewItem('jugador')).getByRole('button', { name: 'Aprobar' }));
    const dialog = within(await screen.findByRole('alertdialog'));
    await user.click(dialog.getByRole('button', { name: 'Aprobar' }));

    expect(await screen.findByText('Otro admin la decidió primero')).toBeInTheDocument();
    expect(await screen.findByText(/No hay reseñas pendientes/)).toBeInTheDocument();
  });

  it('sin pendientes muestra un aviso', async () => {
    server.use(pendingReviewsHandler([]));
    renderWithProviders(<PendingReviewList />);

    expect(await screen.findByText('No hay reseñas pendientes. Todo al día.')).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'Reseñas pendientes' })).not.toBeInTheDocument();
  });
});
