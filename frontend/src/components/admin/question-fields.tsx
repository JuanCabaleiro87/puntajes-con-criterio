'use client';

import { useId, type ReactNode } from 'react';
import { Controller, type UseFormReturn } from 'react-hook-form';
import { Field, FieldError, FieldLabel, FieldSet } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { OPTIONS_PER_QUESTION, type QuestionValues } from '@/lib/games/game-schema';

/** La forma mínima de un formulario que tiene preguntas: el alta y el editor de una pregunta. */
export interface QuestionsFormValues {
  questions: QuestionValues[];
}

interface QuestionFieldsProps {
  form: UseFormReturn<QuestionsFormValues>;
  index: number;
  title: string;
  /** Acciones extra junto al título, como quitar la pregunta. */
  actions?: ReactNode;
}

const OPTION_INDEXES = Array.from({ length: OPTIONS_PER_QUESTION }, (_, index) => index);

/** El texto de una pregunta, sus 4 opciones y cuál es la correcta. */
export function QuestionFields({ form, index, title, actions }: QuestionFieldsProps) {
  const idPrefix = useId();
  const errors = form.formState.errors.questions?.[index];

  return (
    <FieldSet aria-labelledby={`${idPrefix}-title`} className="rounded-lg border p-4">
      <div className="flex items-center justify-between gap-2">
        <h3 id={`${idPrefix}-title`} className="font-medium">
          {title}
        </h3>
        {actions}
      </div>
      <Field data-invalid={!!errors?.text}>
        <FieldLabel htmlFor={`${idPrefix}-text`}>Pregunta</FieldLabel>
        <Input
          id={`${idPrefix}-text`}
          aria-invalid={!!errors?.text}
          {...form.register(`questions.${index}.text`)}
        />
        <FieldError errors={[errors?.text]} />
      </Field>
      <Controller
        control={form.control}
        name={`questions.${index}.correctOption`}
        render={({ field }) => (
          <RadioGroup
            value={Number.isInteger(field.value) ? String(field.value) : ''}
            onValueChange={(value) => field.onChange(Number(value))}
            className="gap-3"
          >
            {OPTION_INDEXES.map((optionIndex) => {
              const inputId = `${idPrefix}-option-${optionIndex}`;
              const optionError = errors?.options?.[optionIndex];
              return (
                <Field key={optionIndex} data-invalid={!!optionError}>
                  <div className="flex items-center gap-3">
                    <RadioGroupItem
                      value={String(optionIndex)}
                      aria-label={`Opción ${optionIndex + 1} es la correcta`}
                    />
                    <FieldLabel htmlFor={inputId} className="sr-only">
                      Opción {optionIndex + 1}
                    </FieldLabel>
                    <Input
                      id={inputId}
                      placeholder={`Opción ${optionIndex + 1}`}
                      aria-invalid={!!optionError}
                      {...form.register(`questions.${index}.options.${optionIndex}`)}
                    />
                  </div>
                  <FieldError errors={[optionError]} />
                </Field>
              );
            })}
          </RadioGroup>
        )}
      />
      <p className="text-muted-foreground text-xs">Marcá el círculo de la opción correcta.</p>
      <FieldError errors={[errors?.correctOption, errors?.options?.root]} />
    </FieldSet>
  );
}
