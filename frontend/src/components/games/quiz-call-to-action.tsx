'use client';

/** La sección para calificar del detalle de un juego, según la sesión y el estado del quiz. */
export function QuizCallToAction({ gameId }: { gameId: string }) {
  return <section aria-label={`Calificar ${gameId}`} />;
}
