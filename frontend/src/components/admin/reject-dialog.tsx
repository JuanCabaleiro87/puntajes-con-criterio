'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useId, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Field, FieldError, FieldLabel } from '@/components/ui/field';
import { Textarea } from '@/components/ui/textarea';
import {
  MAX_REASON_LENGTH,
  MIN_REASON_LENGTH,
  REASON_LENGTH_MESSAGE,
} from '@/lib/reviews/review-rules';

const reasonSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(MIN_REASON_LENGTH, REASON_LENGTH_MESSAGE)
    .max(MAX_REASON_LENGTH, REASON_LENGTH_MESSAGE),
});

type ReasonValues = z.infer<typeof reasonSchema>;

interface RejectDialogProps {
  title: string;
  description: string;
  /** El texto del botón que confirma el rechazo, dentro del diálogo. */
  confirmLabel: string;
  onReject: (reason: string) => void;
  disabled?: boolean;
}

/**
 * El botón "Rechazar", con un diálogo que no deja confirmar sin un motivo válido. Lo usan la
 * moderación de reseñas y la de calificaciones: en las dos, el autor ve el motivo.
 */
export function RejectDialog({
  title,
  description,
  confirmLabel,
  onReject,
  disabled,
}: RejectDialogProps) {
  const fieldId = useId();
  const formId = useId();
  const [open, setOpen] = useState(false);
  const form = useForm<ReasonValues>({
    resolver: zodResolver(reasonSchema),
    mode: 'onChange',
    defaultValues: { reason: '' },
  });
  const { errors } = form.formState;

  // Lo escrito se sigue sin `watch`, que el React Compiler no puede memorizar.
  const [reason, setReason] = useState('');
  const valid = reasonSchema.safeParse({ reason }).success;
  const { onChange: onReasonChange, ...reasonField } = form.register('reason');

  const changeOpen = (next: boolean) => {
    setOpen(next);
    if (!next) {
      form.reset();
      setReason('');
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={changeOpen}>
      <AlertDialogTrigger render={<Button variant="outline" size="sm" disabled={disabled} />}>
        Rechazar
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <form
          id={formId}
          noValidate
          onSubmit={form.handleSubmit(({ reason: trimmed }) => {
            changeOpen(false);
            onReject(trimmed);
          })}
        >
          <Field data-invalid={Boolean(errors.reason)}>
            <FieldLabel htmlFor={fieldId}>Motivo del rechazo</FieldLabel>
            <Textarea
              id={fieldId}
              rows={4}
              aria-invalid={Boolean(errors.reason)}
              {...reasonField}
              onChange={(event) => {
                void onReasonChange(event);
                setReason(event.target.value);
              }}
            />
            <FieldError errors={[errors.reason]} />
          </Field>
        </form>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <Button type="submit" form={formId} variant="destructive" disabled={!valid}>
            {confirmLabel}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
