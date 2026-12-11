'use client';

import Link from 'next/link';
import { useId } from 'react';
import { ApiError, HTTP_CONFLICT, UNEXPECTED_ERROR_MESSAGE } from '@/api/errors';
import { useToast } from '@/components/toaster';
import { Button } from '@/components/ui/button';
import { scoreLabel } from '@/lib/rating/score-label';
import { formatReviewDate } from '@/lib/reviews/format-review-date';
import {
  type PendingReview,
  type ReviewDecisionInput,
  useDecideReview,
  usePendingReviews,
} from '@/lib/reviews/use-reviews';
import { ConfirmDialog } from './confirm-dialog';
import { RejectDialog } from './reject-dialog';

interface PendingReviewItemProps {
  review: PendingReview;
  onDecide: (input: ReviewDecisionInput) => void;
  deciding: boolean;
}

function PendingReviewItem({ review, onDecide, deciding }: PendingReviewItemProps) {
  return (
    <li className="flex flex-col gap-2 rounded-lg border p-4">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <Link href={`/juegos/${review.game.id}`} className="font-semibold underline">
          {review.game.name}
        </Link>
        <span className="font-medium">{review.username}</span>
        <span>
          {review.score} · {scoreLabel(review.score)}
        </span>
        <time dateTime={review.createdAt} className="text-sm text-muted-foreground">
          {formatReviewDate(review.createdAt)}
        </time>
      </div>
      {/* Texto plano: React escapa el HTML, y los saltos de línea se respetan. */}
      <p className="whitespace-pre-line">{review.text}</p>
      {review.mine ? (
        <p className="text-sm text-muted-foreground">La tiene que revisar otro admin.</p>
      ) : (
        <div className="flex gap-2">
          <ConfirmDialog
            actionLabel="Aprobar"
            title={`¿Aprobar la reseña de ${review.username}?`}
            description="Va a aparecer en el detalle del juego."
            confirmVariant="default"
            disabled={deciding}
            onConfirm={() => onDecide({ id: review.id })}
          />
          <RejectDialog
            title={`¿Rechazar la reseña de ${review.username}?`}
            description="El autor va a ver el motivo y va a poder corregirla y mandarla de nuevo."
            confirmLabel="Rechazar reseña"
            disabled={deciding}
            onReject={(reason) => onDecide({ id: review.id, reason })}
          />
        </div>
      )}
    </li>
  );
}

/**
 * Las reseñas pendientes de los juegos activos, de la más vieja a la más nueva, para aprobarlas
 * o rechazarlas con un motivo. Las propias se ven, pero las decide otro admin.
 */
export function PendingReviewList() {
  const titleId = useId();
  const toast = useToast();
  const { data, isPending, isError, hasNextPage, fetchNextPage, isFetchingNextPage } =
    usePendingReviews();
  const decide = useDecideReview();
  const reviews = data?.pages.flatMap((page) => page.items) ?? [];

  const onDecide = (input: ReviewDecisionInput) =>
    decide.mutate(input, {
      onError: (error) => {
        toast.add(
          error instanceof ApiError && error.status === HTTP_CONFLICT
            ? {
                title: 'Otro admin la decidió primero',
                description: 'Actualizamos el listado con lo que queda pendiente.',
              }
            : { title: 'No pudimos guardar la decisión', description: UNEXPECTED_ERROR_MESSAGE },
        );
      },
    });

  if (isPending) return <p className="text-muted-foreground">Cargando reseñas…</p>;
  if (isError) {
    return (
      <p role="alert" className="text-destructive">
        No pudimos cargar las reseñas pendientes. Probá de nuevo en un rato.
      </p>
    );
  }
  if (reviews.length === 0) {
    return <p className="text-muted-foreground">No hay reseñas pendientes. Todo al día.</p>;
  }

  return (
    <div className="flex flex-col gap-3">
      <h2 id={titleId} className="sr-only">
        Reseñas pendientes
      </h2>
      <ul aria-labelledby={titleId} className="flex flex-col gap-3">
        {reviews.map((review) => (
          <PendingReviewItem
            key={review.id}
            review={review}
            onDecide={onDecide}
            deciding={decide.isPending}
          />
        ))}
      </ul>
      {hasNextPage && (
        <Button
          variant="outline"
          className="self-start"
          disabled={isFetchingNextPage}
          onClick={() => void fetchNextPage()}
        >
          Mostrar más
        </Button>
      )}
    </div>
  );
}
