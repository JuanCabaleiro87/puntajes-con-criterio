import { Suspense } from 'react';
import { GameCatalog } from '@/components/games/game-catalog';

export default function Home() {
  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-6 p-8">
      <header className="flex flex-col gap-2">
        <h1 className="text-4xl font-bold tracking-tight">Puntajes con criterio</h1>
        <p className="text-muted-foreground text-lg">
          Calificá videojuegos de 1 a 100. Pero primero, demostrá que los jugaste.
        </p>
      </header>
      {/* El catálogo lee la página de la URL, y eso solo se resuelve en el cliente. */}
      <Suspense fallback={<p className="text-muted-foreground">Cargando juegos…</p>}>
        <GameCatalog />
      </Suspense>
    </main>
  );
}
