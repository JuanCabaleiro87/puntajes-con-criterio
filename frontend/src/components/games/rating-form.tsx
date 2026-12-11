'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useId, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import {
  ApiError,
  HTTP_CONFLICT,
  HTTP_FORBIDDEN,
  HTTP_UNPROCESSABLE_ENTITY,
  UNEXPECTED_ERROR_MESSAGE,
} from '@/api/errors';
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
import { Textarea } from '@/components/ui/textarea';
import { quizQueryKey } from '@/lib/quiz/use-quiz';
import {
  isAtypical,
  JUSTIFICATION_LENGTH_MESSAGE,
  MAX_JUSTIFICATION_LENGTH,
  MIN_JUSTIFICATION_LENGTH,
  type OtherRatings,
} from '@/lib/rating/atypical';
import { MAX_SCORE, MIN_SCORE, scoreLabel } from '@/lib/rating/score-label';
import { myRatingQueryKey, type RateGameInput, useRateGame } from '@/lib/rating/use-rating';

/** El slider arranca en el medio de la escala. */
const INITIAL_SCORE = 50;
const SCORE_MESSAGE = `El puntaje va de ${MIN_SCORE} a ${MAX_SCORE}, sin decimales.`;
/** Sin datos del juego, la regla del anti review bombing no se activa en el formulario. */
const NO_OTHER_RATINGS: OtherRatings = { average: null, count: 0 };

const ratingSchema = z.object({
  score: z.coerce
    .number<string>(SCORE_MESSAGE)
    .int(SCORE_MESSAGE)
    .min(MIN_SCORE, SCORE_MESSAGE)
    .max(MAX_SCORE, SCORE_MESSAGE),
});

const justificationSchema = z
  .string()
  .trim()
  .min(MIN_JUSTIFICATION_LENGTH, JUSTIFICATION_LENGTH_MESSAGE)
  .max(MAX_JUSTIFICATION_LENGTH, JUSTIFICATION_LENGTH_MESSAGE);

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

/** El aviso con humor de un puntaje atípico, con el promedio redondeado que ve el usuario. */
function atypicalMessage(score: number, average: number | null): string {
  const averageText =
    average === null
      ? 'Ese puntaje se aleja mucho del promedio'
      : `El promedio está en ${Math.round(average)}`;
  return `¿${score}? ${averageText}. Contanos por qué: un admin va a revisar tu calificación antes de que cuente.`;
}

interface JustificationFieldProps {
  message: string;
  value: string;
  error?: string;
  onChange: (value: string) => void;
}

function JustificationField({ message, value, error, onChange }: JustificationFieldProps) {
  const fieldId = useId();
  return (
    <Field data-invalid={Boolean(error)}>
      <p className="text-muted-foreground">{message}</p>
      <FieldLabel htmlFor={fieldId}>Justificación</FieldLabel>
      <Textarea
        id={fieldId}
        rows={3}
        value={value}
        aria-invalid={Boolean(error)}
        onChange={(event) => onChange(event.target.value)}
      />
      {error && <FieldError errors={[{ message: error }]} />}
    </Field>
  );
}

/**
 * El formulario para calificar un juego con el quiz aprobado: un slider y un campo sincronizados,
 * el texto que describe el puntaje y una confirmación antes de enviar, porque no hay vuelta atrás.
 * Si el puntaje es atípico para el promedio del juego (`others`), pide una justificación.
 */
export function RatingForm({
  gameId,
  others = NO_OTHER_RATINGS,
}: {
  gameId: string;
  others?: OtherRatings;
}) {
  const fieldId = useId();
  const toast = useToast();
  const queryClient = useQueryClient();
  const rate = useRateGame(gameId);
  const [pending, setPending] = useState<RateGameInput | null>(null);
  const form = useForm<RatingInput, unknown, RatingValues>({
    resolver: zodResolver(ratingSchema),
    mode: 'onChange',
    defaultValues: { score: String(INITIAL_SCORE) },
  });
  const { errors, isValid } = form.formState;

  // El slider muestra el último valor válido: mientras lo escrito no lo es, se queda donde estaba.
  const [score, setScore] = useState(INITIAL_SCORE);
  const { onChange: onScoreTyped, ...scoreField } = form.register('score');

  // El servidor decide con el promedio del momento: si pidió la justificación, se sigue pidiendo.
  const [serverAskedJustification, setServerAskedJustification] = useState(false);
  const atypical = serverAskedJustification || isAtypical(score, others);
  const [justification, setJustification] = useState('');
  const checkedJustification = justificationSchema.safeParse(justification);
  const justificationError =
    justification && !checkedJustification.success
      ? checkedJustification.error.issues[0]?.message
      : undefined;
  const canSubmit = isValid && !rate.isPending && (!atypical || checkedJustification.success);

  const showError = (error: Error) => {
    const status = error instanceof ApiError ? error.status : undefined;
    if (status === HTTP_UNPROCESSABLE_ENTITY && error instanceof ApiError) {
      setServerAskedJustification(true);
      toast.add({ title: 'Hace falta una justificación', description: error.messages.join(' ') });
      return;
    }
    const known = status === undefined ? undefined : ERROR_TOASTS[status];
    toast.add(
      known ?? {
        title: 'No pudimos guardar tu calificación',
        description: UNEXPECTED_ERROR_MESSAGE,
      },
    );
    void queryClient.invalidateQueries({ queryKey: myRatingQueryKey(gameId) });
    void queryClient.invalidateQueries({ queryKey: quizQueryKey(gameId) });
  };

  const submitPending = () => {
    if (pending === null) return;
    rate.mutate(pending, { onError: showError });
    setPending(null);
  };

  return (
    <>
      <form
        noValidate
        className="flex w-full max-w-sm flex-col gap-4"
        onSubmit={form.handleSubmit(({ score: chosen }) =>
          setPending(
            atypical && checkedJustification.success
              ? { score: chosen, justification: checkedJustification.data }
              : { score: chosen },
          ),
        )}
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
        {atypical && (
          <JustificationField
            message={atypicalMessage(score, others.average)}
            value={justification}
            error={justificationError}
            onChange={setJustification}
          />
        )}
        <Button type="submit" className="self-start" disabled={!canSubmit}>
          Calificar
        </Button>
      </form>
      <AlertDialog
        open={pending !== null}
        onOpenChange={(open) => {
          if (!open) setPending(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Le das {pending?.score}?</AlertDialogTitle>
            <AlertDialogDescription>
              {pending !== null && `${scoreLabel(pending.score)}. `}
              Pensalo bien: después no hay vuelta atrás, la calificación no se puede cambiar.
              {pending?.justification !== undefined &&
                ' Va a revisión: un admin tiene que aprobarla antes de que cuente en el promedio.'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Pensarlo mejor</AlertDialogCancel>
            <AlertDialogAction onClick={submitPending}>
              Calificar con {pending?.score}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
