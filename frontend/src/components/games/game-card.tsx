import Link from 'next/link';
import type { components } from '@/api/schema';
import { AverageScore } from './average-score';
import { GameImage } from './game-image';

type GameSummary = components['schemas']['GameSummaryDto'];

export function GameCard({ game }: { game: GameSummary }) {
  return (
    <article className="overflow-hidden rounded-lg border transition-shadow hover:shadow-md">
      <Link href={`/juegos/${game.id}`} className="flex h-full flex-col">
        <GameImage name={game.name} src={game.imageUrl} className="aspect-[460/215] w-full" />
        <div className="flex flex-1 flex-col gap-1 p-3">
          <h2 className="font-semibold leading-tight">{game.name}</h2>
          <p className="text-muted-foreground text-sm">{game.year}</p>
          <AverageScore
            score={game.averageScore}
            count={game.ratingCount}
            className="mt-auto pt-2"
          />
        </div>
      </Link>
    </article>
  );
}
