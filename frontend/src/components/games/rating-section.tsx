'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { buttonVariants } from '@/components/ui/button';
import { useSession } from '@/lib/auth/use-session';
import { cooldownMessage } from '@/lib/quiz/quiz-messages';
import { type QuizState, useQuizState } from '@/lib/quiz/use-quiz';
import type { OtherRatings } from '@/lib/rating/atypical';
import { scoreLabel } from '@/lib/rating/score-label';
import { useMyRating } from '@/lib/rating/use-rating';
import { MyReviewStatus } from './my-review-status';
import { RatingForm } from './rating-form';

/** La calificación propia, ya registrada (no se puede cambiar), y el estado de la reseña. */
function RatedMessage({ gameId, score }: { gameId: string; score: number }) {
  return (
    <>
      <p>
        Ya calificaste este juego: le diste {score} · {scoreLabel(score)}
      </p>
      <Link href="/" className={buttonVariants({ variant: 'outline' })}>
        Volver al catálogo
      </Link>
      <MyReviewStatus gameId={gameId} />
    </>
  );
}

function QuizStatus({ gameId, state }: { gameId: string; state: QuizState }) {
  const quizHref = `/juegos/${gameId}/quiz`;
  switch (state.status) {
    case 'AVAILABLE':
      return (
        <>
          <p className="text-muted-foreground">
            Para calificarlo, primero demostrá que lo jugaste: 3 preguntas, sin margen de error.
          </p>
          <Link href={quizHref} className={buttonVariants()}>
            Responder el quiz
          </Link>
        </>
      );
    case 'IN_PROGRESS':
      return (
        <>
          <p className="text-muted-foreground">
            Dejaste el quiz por la mitad. Te estamos esperando.
          </p>
          <Link href={quizHref} className={buttonVariants()}>
            Seguir con el quiz
          </Link>
        </>
      );
    case 'PASSED':
      return <RatingForm gameId={gameId} />;
    case 'COOLDOWN':
      return <p>{cooldownMessage(state.retryAt)} Sin apuro: el quiz te espera.</p>;
    default: {
      // Si la API suma un estado, TypeScript marca acá que falta mostrarlo.
      const unknownStatus: never = state.status;
      throw new Error(`Estado del quiz desconocido: ${String(unknownStatus)}`);
    }
  }
}

/**
 * La sección para calificar del detalle de un juego: según la sesión, la calificación propia y,
 * si todavía no calificó, el estado del quiz.
 */
export function RatingSection({ gameId }: { gameId: string; others?: OtherRatings }) {
  const { data: user, isPending: sessionPending } = useSession();
  const rating = useMyRating(gameId, Boolean(user));
  const quiz = useQuizState(gameId, rating.data?.status === 'NONE');

  let content: ReactNode = null;
  if (!sessionPending && !user) {
    const next = encodeURIComponent(`/juegos/${gameId}`);
    content = (
      <>
        <p className="text-muted-foreground">¿Lo jugaste? Demostralo y calificalo.</p>
        <Link href={`/ingresar?next=${next}`} className={buttonVariants({ variant: 'outline' })}>
          Iniciá sesión para calificar
        </Link>
      </>
    );
  } else if (rating.data?.status === 'PUBLISHED' && rating.data.score !== undefined) {
    content = <RatedMessage gameId={gameId} score={rating.data.score} />;
  } else if (quiz.data) {
    content = <QuizStatus gameId={gameId} state={quiz.data} />;
  }

  return (
    <section aria-label="Calificar" className="flex flex-col items-start gap-3 border-t pt-4">
      {content}
    </section>
  );
}
