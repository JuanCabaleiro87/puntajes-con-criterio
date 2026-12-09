'use client';

/** El formulario para calificar un juego con el quiz aprobado. */
export function RatingForm({ gameId }: { gameId: string }) {
  return <form data-game={gameId} />;
}
