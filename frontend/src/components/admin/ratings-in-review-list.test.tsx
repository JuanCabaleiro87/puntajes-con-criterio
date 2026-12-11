import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import type { RatingInReview } from '@/lib/rating/use-ratings-in-review';
import {
  APPROVE_RATING_URL,
  ratingInReview,
  ratingsInReviewHandler,
  RATINGS_IN_REVIEW_URL,
  REJECT_RATING_URL,
} from '@/test/fixtures/ratings-in-review';
import { fill } from '@/test/forms';
import { renderWithProviders } from '@/test/render';
import { server } from '@/test/server';
import { RatingsInReviewList } from './ratings-in-review-list';

const REASON = 'Eso habla de tu PC, no del juego.';
const EMPTY = /No hay calificaciones en revisión/;

interface Decision {
  id: string;
  action: 'approve' | 'reject';
  reason?: string;
}

/**
 * Un servidor con las calificaciones en revisión dadas: decidir una la saca del listado. Con
 * `conflict`, las decisiones responden 409, como si otro admin las hubiera decidido antes.
 */
function moderationServer(ratings: RatingInReview[], { conflict = false } = {}) {
  let inReview = [...ratings];
  const decisions: Decision[] = [];
  const decide = (action: Decision['action']) =>
    http.post(action === 'approve' ? APPROVE_RATING_URL : REJECT_RATING_URL, async (info) => {
      const id = String(info.params.id);
      const body =
        action === 'reject' ? ((await info.request.json()) as { reason: string }) : undefined;
      decisions.push({ id, action, reason: body?.reason });
      inReview = inReview.filter((rating) => rating.id !== id);
      if (conflict) {
        return HttpResponse.json(
          { statusCode: 409, message: 'Esa calificación ya fue decidida.' },
          { status: 409 },
        );
      }
      return HttpResponse.json({ status: action === 'approve' ? 'PUBLISHED' : 'REJECTED' });
    });
  server.use(
    http.get(RATINGS_IN_REVIEW_URL, () =>
      HttpResponse.json({ items: inReview, total: inReview.length, page: 1, pageSize: 20 }),
    ),
    decide('approve'),
    decide('reject'),
  );
  return decisions;
}

const ratingItem = async (author: string) => {
  const list = await screen.findByRole('list', { name: 'Calificaciones en revisión' });
  const item = within(list)
    .getAllByRole('listitem')
    .find((li) => within(li).queryByText(author));
  if (!item) throw new Error(`No está la calificación de ${author}`);
  return item;
};

describe('RatingsInReviewList', () => {
  it('muestra el juego enlazado, el autor, el puntaje, el promedio actual, la fecha y la justificación', async () => {
    const rating = ratingInReview(1, {
      username: 'jugador',
      score: 15,
      justification: 'Se cuelga cada dos por tres.',
      createdAt: '2026-12-08T15:00:00.000Z',
    });
    server.use(ratingsInReviewHandler([rating]));
    renderWithProviders(<RatingsInReviewList />);

    const item = within(await ratingItem('jugador'));
    expect(item.getByRole('link', { name: 'Celeste' })).toHaveAttribute(
      'href',
      `/juegos/${rating.game.id}`,
    );
    expect(item.getByText('15 · Injugable')).toBeInTheDocument();
    expect(item.getByText('Promedio actual: 88 (5 calificaciones)')).toBeInTheDocument();
    expect(item.getByText('8 de diciembre de 2026')).toBeInTheDocument();
    expect(item.getByText('Se cuelga cada dos por tres.')).toBeInTheDocument();
  });

  it('aprobar pide confirmación y la calificación desaparece', async () => {
    const user = userEvent.setup();
    const rating = ratingInReview(1, { username: 'jugador' });
    const decisions = moderationServer([rating]);
    renderWithProviders(<RatingsInReviewList />);

    await user.click(within(await ratingItem('jugador')).getByRole('button', { name: 'Aprobar' }));
    expect(decisions).toEqual([]);
    const dialog = within(await screen.findByRole('alertdialog'));
    await user.click(dialog.getByRole('button', { name: 'Aprobar' }));

    await waitFor(() => expect(decisions).toEqual([{ id: rating.id, action: 'approve' }]));
    expect(await screen.findByText(EMPTY)).toBeInTheDocument();
  });

  it('rechazar exige un motivo válido y lo manda', async () => {
    const user = userEvent.setup();
    const rating = ratingInReview(1, { username: 'jugador' });
    const decisions = moderationServer([rating]);
    renderWithProviders(<RatingsInReviewList />);

    await user.click(within(await ratingItem('jugador')).getByRole('button', { name: 'Rechazar' }));
    const dialog = within(await screen.findByRole('alertdialog'));
    const confirm = dialog.getByRole('button', { name: 'Rechazar calificación' });
    expect(confirm).toBeDisabled();

    await fill(user, dialog.getByRole('textbox', { name: 'Motivo del rechazo' }), REASON);
    await user.click(confirm);

    await waitFor(() =>
      expect(decisions).toEqual([{ id: rating.id, action: 'reject', reason: REASON }]),
    );
    expect(await screen.findByText(EMPTY)).toBeInTheDocument();
  });

  it('las propias no se pueden decidir', async () => {
    server.use(ratingsInReviewHandler([ratingInReview(1, { username: 'admin', mine: true })]));
    renderWithProviders(<RatingsInReviewList />);

    const item = within(await ratingItem('admin'));
    expect(item.getByText('La tiene que revisar otro admin.')).toBeInTheDocument();
    expect(item.queryByRole('button', { name: 'Aprobar' })).not.toBeInTheDocument();
    expect(item.queryByRole('button', { name: 'Rechazar' })).not.toBeInTheDocument();
  });

  it('si otro admin la decidió primero avisa y recarga el listado', async () => {
    const user = userEvent.setup();
    moderationServer([ratingInReview(1, { username: 'jugador' })], { conflict: true });
    renderWithProviders(<RatingsInReviewList />);

    await user.click(within(await ratingItem('jugador')).getByRole('button', { name: 'Aprobar' }));
    const dialog = within(await screen.findByRole('alertdialog'));
    await user.click(dialog.getByRole('button', { name: 'Aprobar' }));

    expect(await screen.findByText('Otro admin la decidió primero')).toBeInTheDocument();
    expect(await screen.findByText(EMPTY)).toBeInTheDocument();
  });

  it('sin calificaciones en revisión muestra un aviso', async () => {
    server.use(ratingsInReviewHandler([]));
    renderWithProviders(<RatingsInReviewList />);

    expect(
      await screen.findByText('No hay calificaciones en revisión. Todo al día.'),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('list', { name: 'Calificaciones en revisión' }),
    ).not.toBeInTheDocument();
  });
});
