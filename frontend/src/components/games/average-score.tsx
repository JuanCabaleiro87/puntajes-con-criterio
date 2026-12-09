import { MAX_SCORE } from '@/lib/rating/score-label';
import { cn } from '@/lib/utils';

const ratingsLabel = (count: number) =>
  count === 1 ? '1 calificación' : `${count} calificaciones`;

/**
 * El puntaje promedio publicado, redondeado, con la cantidad de calificaciones; o un aviso si
 * todavía no hay. El promedio no lleva el texto descriptivo del puntaje.
 */
export function AverageScore({
  score,
  count,
  className,
}: {
  score: number | null;
  count: number;
  className?: string;
}) {
  if (score === null) {
    return (
      <p className={cn('text-muted-foreground text-sm', className)}>Sin calificaciones todavía</p>
    );
  }
  return (
    <p className={cn('text-sm font-semibold', className)}>
      {`${Math.round(score)} / ${MAX_SCORE} · ${ratingsLabel(count)}`}
    </p>
  );
}
