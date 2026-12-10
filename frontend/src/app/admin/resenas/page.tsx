import type { Metadata } from 'next';
import Link from 'next/link';
import { PendingReviewList } from '@/components/admin/pending-review-list';

export const metadata: Metadata = { title: 'Reseñas · Administración · Puntajes con criterio' };

// Solo llegan los administradores: proxy.ts redirige al resto antes de renderizar.
export default function AdminReviewsPage() {
  return (
    <main className="mx-auto flex max-w-4xl flex-col gap-6 p-8">
      <Link href="/admin" className="text-muted-foreground text-sm">
        ← Volver a la administración
      </Link>
      <h1 className="text-3xl font-bold tracking-tight">Reseñas pendientes</h1>
      <PendingReviewList />
    </main>
  );
}
