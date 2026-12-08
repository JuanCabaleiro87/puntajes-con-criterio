import Link from 'next/link';

/** El enlace para volver al listado de administración, en el alta y en la edición. */
export function BackToGamesLink() {
  return (
    <Link href="/admin/juegos" className="text-muted-foreground text-sm">
      ← Volver a los juegos
    </Link>
  );
}
