import type { Metadata } from 'next';
import Link from 'next/link';
import { PendingReviewsLink } from '@/components/admin/pending-reviews-link';
import { RatingsInReviewLink } from '@/components/admin/ratings-in-review-link';
import { buttonVariants } from '@/components/ui/button';

export const metadata: Metadata = { title: 'Administración · Puntajes con criterio' };

// Solo llegan los administradores: proxy.ts redirige al resto antes de renderizar.
export default function AdminPage() {
  return (
    <main className="mx-auto flex max-w-4xl flex-col gap-4 p-8">
      <h1 className="text-3xl font-bold tracking-tight">Administración</h1>
      <p className="text-muted-foreground">
        Desde acá gestionás el catálogo y moderás las reseñas y las calificaciones atípicas.
      </p>
      <div className="flex flex-wrap gap-3">
        <Link href="/admin/juegos" className={buttonVariants()}>
          Juegos y preguntas
        </Link>
        <PendingReviewsLink />
        <RatingsInReviewLink />
      </div>
    </main>
  );
}
