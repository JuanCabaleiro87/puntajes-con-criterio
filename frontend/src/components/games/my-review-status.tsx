'use client';

import { useMyReview } from '@/lib/reviews/use-reviews';
import { RejectionReasonDialog } from './rejection-reason-dialog';
import { ReviewForm } from './review-form';

/**
 * La reseña propia de un juego ya calificado: la invitación a escribirla, su estado y, si la
 * rechazaron, el motivo y el formulario precargado para corregirla.
 */
export function MyReviewStatus({ gameId }: { gameId: string }) {
  const { data: review } = useMyReview(gameId);
  if (!review) return null;

  switch (review.status) {
    case 'NONE':
      return (
        <>
          <p className="text-muted-foreground">
            Si querés, podés dejar una reseña, que quedará pendiente hasta que la apruebe un admin.
          </p>
          <ReviewForm gameId={gameId} />
        </>
      );
    case 'PENDING':
      return <p className="text-muted-foreground">Tu reseña está esperando que un admin la lea.</p>;
    case 'APPROVED':
      return <p className="text-muted-foreground">Tu reseña está publicada.</p>;
    case 'REJECTED':
      return (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <p>Un admin rechazó tu reseña. Podés corregirla y mandarla de nuevo.</p>
            <RejectionReasonDialog
              title="Por qué se rechazó tu reseña"
              reason={review.rejectionReason ?? ''}
            />
          </div>
          <ReviewForm gameId={gameId} initialText={review.text} />
        </>
      );
    default: {
      // Si la API suma un estado, TypeScript marca acá que falta mostrarlo.
      const unknownStatus: never = review.status;
      throw new Error(`Estado de la reseña desconocido: ${String(unknownStatus)}`);
    }
  }
}
