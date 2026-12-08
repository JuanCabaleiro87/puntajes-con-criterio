import type { Metadata } from 'next';
import { AdminGameList } from '@/components/admin/admin-game-list';

export const metadata: Metadata = { title: 'Juegos · Administración · Puntajes con criterio' };

// Solo llegan los administradores: proxy.ts redirige al resto antes de renderizar.
export default function AdminGamesPage() {
  return (
    <main className="mx-auto flex max-w-4xl flex-col gap-6 p-8">
      <h1 className="text-3xl font-bold tracking-tight">Juegos</h1>
      <AdminGameList />
    </main>
  );
}
