import { Suspense } from 'react';
import { GameDetailRoute } from '@/components/games/game-detail';

export default function GamePage() {
  return (
    <main className="mx-auto max-w-5xl p-8">
      {/* El id sale de la URL, que solo se conoce al pedir la página. */}
      <Suspense fallback={<p className="text-muted-foreground">Cargando juego…</p>}>
        <GameDetailRoute />
      </Suspense>
    </main>
  );
}
