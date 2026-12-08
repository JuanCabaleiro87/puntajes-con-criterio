'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { FieldError } from '@/components/ui/field';
import { questionSchema, type QuestionValues } from '@/lib/games/game-schema';
import { emptyQuestion } from './create-game-form';
import { QuestionFields, type QuestionsFormValues } from './question-fields';

// Una sola pregunta, con la misma forma que el alta para reusar QuestionFields.
const singleQuestionSchema = z.object({ questions: z.array(questionSchema).length(1) });

interface QuestionEditorProps {
  title: string;
  initial?: QuestionValues;
  pending: boolean;
  errorMessage?: string;
  onSave: (question: QuestionValues) => void;
  onCancel: () => void;
}

/** El formulario para agregar o editar una pregunta del banco. */
export function QuestionEditor({
  title,
  initial,
  pending,
  errorMessage,
  onSave,
  onCancel,
}: QuestionEditorProps) {
  const form = useForm<QuestionsFormValues>({
    resolver: zodResolver(singleQuestionSchema),
    defaultValues: { questions: [initial ?? emptyQuestion()] },
  });

  return (
    <form
      noValidate
      className="flex flex-col gap-3"
      onSubmit={form.handleSubmit(({ questions: [question] }) => onSave(question))}
    >
      <QuestionFields form={form} index={0} title={title} />
      <FieldError>{errorMessage}</FieldError>
      <div className="flex gap-2">
        <Button type="submit" disabled={pending}>
          Guardar pregunta
        </Button>
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancelar
        </Button>
      </div>
    </form>
  );
}
