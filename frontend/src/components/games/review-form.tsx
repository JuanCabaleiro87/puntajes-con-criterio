'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useId, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { ApiError, HTTP_CONFLICT, saveErrorMessage } from '@/api/errors';
import { useToast } from '@/components/toaster';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field';
import { Textarea } from '@/components/ui/textarea';
import {
  MAX_REVIEW_LENGTH,
  MIN_REVIEW_LENGTH,
  REVIEW_LENGTH_MESSAGE,
} from '@/lib/reviews/review-rules';
import { myReviewQueryKey, useWriteReview } from '@/lib/reviews/use-reviews';

const reviewSchema = z.object({
  text: z
    .string()
    .trim()
    .min(MIN_REVIEW_LENGTH, REVIEW_LENGTH_MESSAGE)
    .max(MAX_REVIEW_LENGTH, REVIEW_LENGTH_MESSAGE),
});

type ReviewValues = z.infer<typeof reviewSchema>;

/**
 * El formulario para escribir una reseña, opcionalmente precargado (con el texto de una
 * rechazada, para corregirla). Al enviarla, la sección pasa a mostrarla pendiente.
 */
export function ReviewForm({ gameId, initialText = '' }: { gameId: string; initialText?: string }) {
  const fieldId = useId();
  const toast = useToast();
  const queryClient = useQueryClient();
  const write = useWriteReview(gameId);
  const form = useForm<ReviewValues>({
    resolver: zodResolver(reviewSchema),
    mode: 'onChange',
    defaultValues: { text: initialText },
  });
  const { errors } = form.formState;

  // Lo escrito se sigue sin `watch`, que el React Compiler no puede memorizar. Sirve para el
  // contador y para habilitar el envío, también con un texto precargado que nadie tocó todavía.
  const [text, setText] = useState(initialText);
  const valid = reviewSchema.safeParse({ text }).success;
  const { onChange: onTextChange, ...textField } = form.register('text');

  const submit = ({ text }: ReviewValues) =>
    write.mutate(text, {
      onError: (error) => {
        if (error instanceof ApiError && error.status === HTTP_CONFLICT) {
          toast.add({
            title: 'Ya tenías una reseña en camino',
            description: 'Te mostramos la que quedó registrada.',
          });
        } else {
          toast.add({
            title: 'No pudimos guardar tu reseña',
            description: saveErrorMessage(error),
          });
        }
        void queryClient.invalidateQueries({ queryKey: myReviewQueryKey(gameId) });
      },
    });

  return (
    <form
      noValidate
      className="flex w-full max-w-xl flex-col gap-3"
      onSubmit={form.handleSubmit(submit)}
    >
      <Field data-invalid={Boolean(errors.text)}>
        <FieldLabel htmlFor={fieldId}>Tu reseña</FieldLabel>
        <Textarea
          id={fieldId}
          rows={5}
          aria-invalid={Boolean(errors.text)}
          {...textField}
          onChange={(event) => {
            void onTextChange(event);
            setText(event.target.value);
          }}
        />
        <FieldDescription>
          {text.length} / {MAX_REVIEW_LENGTH}
        </FieldDescription>
        <FieldError errors={[errors.text]} />
      </Field>
      <Button type="submit" className="self-start" disabled={!valid || write.isPending}>
        Enviar reseña
      </Button>
    </form>
  );
}
