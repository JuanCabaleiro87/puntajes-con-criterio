'use client';

import { useId } from 'react';
import { Button } from '@/components/ui/button';
import { scoreLabel } from '@/lib/rating/score-label';
import { formatReviewDate } from '@/lib/reviews/format-review-date';
import { type PublicReview, useGameReviews } from '@/lib/reviews/use-reviews';

function ReviewItem({ review }: { review: PublicReview }) {
  return (
    <li className="flex flex-col gap-1 rounded-lg border p-4">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span className="font-medium">{review.username}</span>
        <span className="font-semibold">
          {review.score} · {scoreLabel(review.score)}
        </span>
        <time dateTime={review.approvedAt} className="text-sm text-muted-foreground">
          {formatReviewDate(review.approvedAt)}
        </time>
      </div>
      {/* Texto plano: React escapa el HTML, y los saltos de línea se respetan. */}
      <p className="whitespace-pre-line">{review.text}</p>
    </li>
  );
}

/**
 * Las reseñas aprobadas de un juego, de la aprobada más recientemente a la más vieja, de a 10,
 * con "Mostrar más" mientras queden.
 */
export function GameReviews({ gameId }: { gameId: string }) {
  const titleId = useId();
  const { data, isPending, isError, hasNextPage, fetchNextPage, isFetchingNextPage } =
    useGameReviews(gameId);
  const reviews = data?.pages.flatMap((page) => page.items) ?? [];

  let content;
  if (isPending) {
    content = <p className="text-muted-foreground">Cargando reseñas…</p>;
  } else if (isError) {
    content = (
      <p role="alert" className="text-destructive">
        No pudimos cargar las reseñas. Probá de nuevo en un rato.
      </p>
    );
  } else if (reviews.length === 0) {
    content = (
      <p className="text-muted-foreground">Todavía no hay reseñas. La primera puede ser la tuya.</p>
    );
  } else {
    content = (
      <>
        <ul aria-labelledby={titleId} className="flex flex-col gap-3">
          {reviews.map((review) => (
            <ReviewItem key={review.id} review={review} />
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
      </>
    );
  }

  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-3 border-t pt-4">
      <h2 id={titleId} className="text-xl font-semibold">
        Reseñas
      </h2>
      {content}
    </section>
  );
}
