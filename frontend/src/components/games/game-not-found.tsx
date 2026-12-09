import Link from 'next/link';
import { buttonVariants } from '@/components/ui/button';

/** Lo que se muestra cuando el juego no existe o fue dado de baja. */
export function GameNotFound() {
  return (
    <div className="flex flex-col items-start gap-4">
      <h1 className="text-3xl font-bold tracking-tight">No encontramos ese juego</h1>
      <p className="text-muted-foreground">
        Capaz lo dieron de baja, o el link está mal. Pasa en las mejores familias.
      </p>
      <Link href="/" className={buttonVariants({ variant: 'outline' })}>
        Volver al catálogo
      </Link>
    </div>
  );
}
