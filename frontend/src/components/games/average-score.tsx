import { cn } from '@/lib/utils';

/** El puntaje promedio publicado, o un aviso si todavía no hay calificaciones. */
export function AverageScore({
  score,
  className,
}: {
  score: number | null;
  count?: number;
  className?: string;
}) {
  if (score === null) {
    return (
      <p className={cn('text-muted-foreground text-sm', className)}>Sin calificaciones todavía</p>
    );
  }
  return <p className={cn('text-sm font-semibold', className)}>{Math.round(score)} / 100</p>;
}
