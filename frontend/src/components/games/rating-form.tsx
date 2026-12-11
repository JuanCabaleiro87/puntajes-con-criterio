'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useId, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { ApiError, HTTP_CONFLICT, HTTP_FORBIDDEN, UNEXPECTED_ERROR_MESSAGE } from '@/api/errors';
import { useToast } from '@/components/toaster';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Field, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Slider } from '@/components/ui/slider';
import { quizQueryKey } from '@/lib/quiz/use-quiz';
import type { OtherRatings } from '@/lib/rating/atypical';
import { MAX_SCORE, MIN_SCORE, scoreLabel } from '@/lib/rating/score-label';
import { myRatingQueryKey, useRateGame } from '@/lib/rating/use-rating';

/** El slider arranca en el medio de la escala. */
const INITIAL_SCORE = 50;
const SCORE_MESSAGE = `El puntaje va de ${MIN_SCORE} a ${MAX_SCORE}, sin decimales.`;

const ratingSchema = z.object({
  score: z.coerce
    .number<string>(SCORE_MESSAGE)
    .int(SCORE_MESSAGE)
    .min(MIN_SCORE, SCORE_MESSAGE)
    .max(MAX_SCORE, SCORE_MESSAGE),
});

type RatingInput = z.input<typeof ratingSchema>;
type RatingValues = z.output<typeof ratingSchema>;

const ERROR_TOASTS: Record<number, { title: string; description: string }> = {
  [HTTP_CONFLICT]: {
    title: 'Ya habías calificado este juego',
    description: 'La calificación no se puede cambiar: te mostramos la que quedó.',
  },
  [HTTP_FORBIDDEN]: {
    title: 'Primero, el quiz',
    description: 'Para calificar este juego tenés que tener el quiz aprobado.',
  },
};

/**
 * El formulario para calificar un juego con el quiz aprobado: un slider y un campo sincronizados,
 * el texto que describe el puntaje y una confirmación antes de enviar, porque no hay vuelta atrás.
 */
export function RatingForm({ gameId }: { gameId: string; others?: OtherRatings }) {
  const fieldId = useId();
  const toast = useToast();
  const queryClient = useQueryClient();
  const rate = useRateGame(gameId);
  const [pendingScore, setPendingScore] = useState<number | null>(null);
  const form = useForm<RatingInput, unknown, RatingValues>({
    resolver: zodResolver(ratingSchema),
    mode: 'onChange',
    defaultValues: { score: String(INITIAL_SCORE) },
  });
  const { errors, isValid } = form.formState;

  // El slider muestra el último valor válido: mientras lo escrito no lo es, se queda donde estaba.
  const [score, setScore] = useState(INITIAL_SCORE);
  const { onChange: onScoreTyped, ...scoreField } = form.register('score');

  const submitPendingScore = () => {
    if (pendingScore === null) return;
    rate.mutate(pendingScore, {
      onError: (error) => {
        const status = error instanceof ApiError ? error.status : undefined;
        const known = status === undefined ? undefined : ERROR_TOASTS[status];
        toast.add(
          known ?? {
            title: 'No pudimos guardar tu calificación',
            description: UNEXPECTED_ERROR_MESSAGE,
          },
        );
        void queryClient.invalidateQueries({ queryKey: myRatingQueryKey(gameId) });
        void queryClient.invalidateQueries({ queryKey: quizQueryKey(gameId) });
      },
    });
    setPendingScore(null);
  };

  return (
    <>
      <form
        noValidate
        className="flex w-full max-w-sm flex-col gap-4"
        onSubmit={form.handleSubmit(({ score: chosen }) => setPendingScore(chosen))}
      >
        <Field data-invalid={Boolean(errors.score)}>
          <FieldLabel htmlFor={fieldId}>Puntaje</FieldLabel>
          <div className="flex items-center gap-4">
            <Slider
              min={MIN_SCORE}
              max={MAX_SCORE}
              value={[score]}
              thumbLabel="Puntaje"
              onValueChange={(value) => {
                const [next] = Array.isArray(value) ? value : [value];
                setScore(next);
                form.setValue('score', String(next), { shouldValidate: true });
              }}
            />
            <Input
              id={fieldId}
              type="number"
              inputMode="numeric"
              min={MIN_SCORE}
              max={MAX_SCORE}
              className="w-20"
              aria-invalid={Boolean(errors.score)}
              {...scoreField}
              onChange={(event) => {
                void onScoreTyped(event);
                const typed = ratingSchema.shape.score.safeParse(event.target.value);
                if (typed.success) setScore(typed.data);
              }}
            />
          </div>
          {errors.score ? (
            <FieldError errors={[errors.score]} />
          ) : (
            <p className="text-lg font-semibold">{scoreLabel(score)}</p>
          )}
        </Field>
        <Button type="submit" className="self-start" disabled={!isValid || rate.isPending}>
          Calificar
        </Button>
      </form>
      <AlertDialog
        open={pendingScore !== null}
        onOpenChange={(open) => {
          if (!open) setPendingScore(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Le das {pendingScore}?</AlertDialogTitle>
            <AlertDialogDescription>
              {pendingScore !== null && `${scoreLabel(pendingScore)}. `}
              Pensalo bien: después no hay vuelta atrás, la calificación no se puede cambiar.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Pensarlo mejor</AlertDialogCancel>
            <AlertDialogAction onClick={submitPendingScore}>
              Calificar con {pendingScore}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
