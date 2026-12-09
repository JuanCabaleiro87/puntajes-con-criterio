'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useId } from 'react';
import { ApiError, HTTP_NOT_FOUND } from '@/api/errors';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { useGame } from '@/lib/games/use-games';
import { AverageScore } from './average-score';
import { GameImage } from './game-image';
import { QuizCallToAction } from './quiz-call-to-action';

function OptionList({ title, items }: { title: string; items: { id: number; name: string }[] }) {
  const titleId = useId();
  return (
    <div className="flex flex-col gap-2">
      <h2 id={titleId} className="text-sm font-medium">
        {title}
      </h2>
      <ul aria-labelledby={titleId} className="flex flex-wrap gap-2">
        {items.map((item) => (
          <li key={item.id}>
            <Badge variant="secondary">{item.name}</Badge>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** El detalle público de un juego. Nunca muestra sus preguntas: la API ni siquiera las manda. */
export function GameDetail({ id }: { id: string }) {
  const { data: game, isPending, error } = useGame(id);

  if (isPending) return <p className="text-muted-foreground">Cargando juego…</p>;
  if (error instanceof ApiError && error.status === HTTP_NOT_FOUND) {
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
  if (!game) {
    return (
      <p role="alert" className="text-destructive">
        No pudimos cargar el juego. Probá de nuevo en un rato.
      </p>
    );
  }

  return (
    <article className="grid gap-8 md:grid-cols-[2fr_3fr]">
      <GameImage name={game.name} src={game.imageUrl} className="w-full rounded-lg" />
      <div className="flex flex-col gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{game.name}</h1>
          <p className="text-muted-foreground">{game.year}</p>
        </div>
        <AverageScore score={game.averageScore} className="text-base" />
        <p>{game.description}</p>
        <OptionList title="Géneros" items={game.genres} />
        <OptionList title="Plataformas" items={game.platforms} />
        <QuizCallToAction gameId={game.id} />
      </div>
    </article>
  );
}

/** El detalle del juego cuyo id viene en la URL (`/juegos/[id]`). */
export function GameDetailRoute() {
  const { id } = useParams<{ id: string }>();
  return <GameDetail id={id} />;
}
