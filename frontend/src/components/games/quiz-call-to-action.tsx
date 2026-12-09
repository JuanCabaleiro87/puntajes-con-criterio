'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { buttonVariants } from '@/components/ui/button';
import { useSession } from '@/lib/auth/use-session';
import { formatRetryAt } from '@/lib/quiz/format-retry-at';
import { type QuizState, useQuizState } from '@/lib/quiz/use-quiz';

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
      return <p>Quiz aprobado: en espera de calificación.</p>;
    case 'COOLDOWN':
      return (
        <p>
          Andá a terminar el juego y volvé el {formatRetryAt(state.retryAt ?? '')}. Sin apuro: el
          quiz te espera.
        </p>
      );
    default: {
      // Si la API suma un estado, TypeScript marca acá que falta mostrarlo.
      const unknownStatus: never = state.status;
      throw new Error(`Estado del quiz desconocido: ${String(unknownStatus)}`);
    }
  }
}

/** La sección para calificar del detalle de un juego, según la sesión y el estado del quiz. */
export function QuizCallToAction({ gameId }: { gameId: string }) {
  const { data: user, isPending: sessionPending } = useSession();
  const quiz = useQuizState(gameId, Boolean(user));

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
  } else if (quiz.data) {
    content = <QuizStatus gameId={gameId} state={quiz.data} />;
  }

  return (
    <section aria-label="Calificar" className="flex flex-col items-start gap-3 border-t pt-4">
      {content}
    </section>
  );
}
