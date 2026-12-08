import type { Metadata } from 'next';
import { connection } from 'next/server';
import { Suspense } from 'react';
import { BackToGamesLink } from '@/components/admin/back-to-games-link';
import { CreateGameForm } from '@/components/admin/create-game-form';

export const metadata: Metadata = { title: 'Nuevo juego · Puntajes con criterio' };

/**
 * El formulario genera ids al azar para sus preguntas (useFieldArray), así que se arma en cada
 * request y no al compilar. Es una página de administración: no gana nada con prerenderizarse.
 */
async function DynamicCreateGameForm() {
  await connection();
  return <CreateGameForm />;
}

// Solo llegan los administradores: proxy.ts redirige al resto antes de renderizar.
export default function NewGamePage() {
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 p-8">
      <BackToGamesLink />
      <h1 className="text-3xl font-bold tracking-tight">Nuevo juego</h1>
      <Suspense fallback={<p className="text-muted-foreground">Cargando formulario…</p>}>
        <DynamicCreateGameForm />
      </Suspense>
    </main>
  );
}
