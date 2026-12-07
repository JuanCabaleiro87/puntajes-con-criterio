import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Administración · Puntajes con criterio' };

// Solo llegan los administradores: proxy.ts redirige al resto antes de renderizar.
export default function AdminPage() {
  return (
    <main className="mx-auto flex max-w-4xl flex-col gap-2 p-8">
      <h1 className="text-3xl font-bold tracking-tight">Administración</h1>
      <p className="text-muted-foreground">
        Acá vas a gestionar juegos, preguntas y reseñas. Por ahora, solo hay silencio.
      </p>
    </main>
  );
}
