import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { EditGameRoute } from '@/components/admin/edit-game-route';

export const metadata: Metadata = { title: 'Editar juego · Puntajes con criterio' };

// Solo llegan los administradores: proxy.ts redirige al resto antes de renderizar.
export default function EditGamePage() {
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 p-8">
      <Link href="/admin/juegos" className="text-muted-foreground text-sm">
        ← Volver a los juegos
      </Link>
      <h1 className="text-3xl font-bold tracking-tight">Editar juego</h1>
      {/* El id sale de la URL, que solo se conoce al pedir la página. */}
      <Suspense fallback={<p className="text-muted-foreground">Cargando juego…</p>}>
        <EditGameRoute />
      </Suspense>
    </main>
  );
}
