import type { Metadata } from 'next';
import { CreateGameForm } from '@/components/admin/create-game-form';

export const metadata: Metadata = { title: 'Nuevo juego · Puntajes con criterio' };

// Solo llegan los administradores: proxy.ts redirige al resto antes de renderizar.
export default function NewGamePage() {
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 p-8">
      <h1 className="text-3xl font-bold tracking-tight">Nuevo juego</h1>
      <CreateGameForm />
    </main>
  );
}
