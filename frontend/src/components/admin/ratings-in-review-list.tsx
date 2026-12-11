'use client';

import Link from 'next/link';
import { useId } from 'react';
import { ApiError, HTTP_CONFLICT, UNEXPECTED_ERROR_MESSAGE } from '@/api/errors';
import { useToast } from '@/components/toaster';
import { Button } from '@/components/ui/button';
import { scoreLabel } from '@/lib/rating/score-label';
import {
  type RatingDecisionInput,
  type RatingInReview,
  useDecideRating,
  useRatingsInReview,
} from '@/lib/rating/use-ratings-in-review';
import { formatReviewDate } from '@/lib/reviews/format-review-date';
import { ConfirmDialog } from './confirm-dialog';
import { RejectDialog } from './reject-dialog';

/** El promedio publicado del juego, que no incluye la calificación en revisión. */
function currentAverage({ averageScore, ratingCount }: RatingInReview['game']): string {
  if (averageScore === null) return 'Sin calificaciones publicadas';
  const count = ratingCount === 1 ? '1 calificación' : `${ratingCount} calificaciones`;
  return `Promedio actual: ${Math.round(averageScore)} (${count})`;
}

interface RatingItemProps {
  rating: RatingInReview;
  onDecide: (input: RatingDecisionInput) => void;
  deciding: boolean;
}

function RatingItem({ rating, onDecide, deciding }: RatingItemProps) {
  return (
    <li className="flex flex-col gap-2 rounded-lg border p-4">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <Link href={`/juegos/${rating.game.id}`} className="font-semibold underline">
          {rating.game.name}
        </Link>
        <span className="font-medium">{rating.username}</span>
        <span>
          {rating.score} · {scoreLabel(rating.score)}
        </span>
        <span className="text-sm text-muted-foreground">{currentAverage(rating.game)}</span>
        <time dateTime={rating.createdAt} className="text-sm text-muted-foreground">
          {formatReviewDate(rating.createdAt)}
        </time>
      </div>
      {/* Texto plano: React escapa el HTML, y los saltos de línea se respetan. */}
      <p className="whitespace-pre-line">{rating.justification}</p>
      {rating.mine ? (
        <p className="text-sm text-muted-foreground">La tiene que revisar otro admin.</p>
      ) : (
        <div className="flex gap-2">
          <ConfirmDialog
            actionLabel="Aprobar"
            title={`¿Aprobar el ${rating.score} de ${rating.username}?`}
            description="Va a entrar al promedio del juego, y el autor va a poder escribir su reseña."
            confirmVariant="default"
            disabled={deciding}
            onConfirm={() => onDecide({ id: rating.id })}
          />
          <RejectDialog
            title={`¿Rechazar el ${rating.score} de ${rating.username}?`}
            description="No va a contar en el promedio. El autor va a ver el motivo y va a poder calificar de nuevo."
            confirmLabel="Rechazar calificación"
            disabled={deciding}
            onReject={(reason) => onDecide({ id: rating.id, reason })}
          />
        </div>
      )}
    </li>
  );
}

/**
 * Las calificaciones atípicas en revisión de los juegos activos, de la más vieja a la más nueva,
 * para aprobarlas o rechazarlas con un motivo. Las propias se ven, pero las decide otro admin.
 */
export function RatingsInReviewList() {
  const titleId = useId();
  const toast = useToast();
  const { data, isPending, isError, hasNextPage, fetchNextPage, isFetchingNextPage } =
    useRatingsInReview();
  const decide = useDecideRating();
  const ratings = data?.pages.flatMap((page) => page.items) ?? [];

  const onDecide = (input: RatingDecisionInput) =>
    decide.mutate(input, {
      onError: (error) => {
        toast.add(
          error instanceof ApiError && error.status === HTTP_CONFLICT
            ? {
                title: 'Otro admin la decidió primero',
                description: 'Actualizamos el listado con lo que queda en revisión.',
              }
            : { title: 'No pudimos guardar la decisión', description: UNEXPECTED_ERROR_MESSAGE },
        );
      },
    });

  if (isPending) return <p className="text-muted-foreground">Cargando calificaciones…</p>;
  if (isError) {
    return (
      <p role="alert" className="text-destructive">
        No pudimos cargar las calificaciones en revisión. Probá de nuevo en un rato.
      </p>
    );
  }
  if (ratings.length === 0) {
    return <p className="text-muted-foreground">No hay calificaciones en revisión. Todo al día.</p>;
  }

  return (
    <div className="flex flex-col gap-3">
      <h2 id={titleId} className="sr-only">
        Calificaciones en revisión
      </h2>
      <ul aria-labelledby={titleId} className="flex flex-col gap-3">
        {ratings.map((rating) => (
          <RatingItem
            key={rating.id}
            rating={rating}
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
