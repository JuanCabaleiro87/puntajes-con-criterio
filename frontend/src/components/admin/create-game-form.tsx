'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useFieldArray, useForm, type UseFormReturn } from 'react-hook-form';
import { api } from '@/api/client';
import { ApiError, saveErrorMessage } from '@/api/errors';
import { useToast } from '@/components/toaster';
import { Button } from '@/components/ui/button';
import { FieldError, FieldGroup, FieldLegend, FieldSet } from '@/components/ui/field';
import {
  type CreateGameValues,
  createGameSchema,
  type GameDataValues,
  MIN_QUESTIONS_PER_GAME,
  type QuestionValues,
} from '@/lib/games/game-schema';
import { GAMES_QUERY_KEY } from '@/lib/games/use-games';
import { ADMIN_GAMES_PATH } from './admin-game-list';
import { GameDataFields } from './game-data-fields';
import { QuestionFields, type QuestionsFormValues } from './question-fields';

/** Una pregunta vacía. Sin opción correcta marcada: el esquema la exige antes de enviar. */
export const emptyQuestion = (): QuestionValues =>
  ({ text: '', options: ['', '', '', ''], correctOption: undefined }) as unknown as QuestionValues;

async function createGame(body: CreateGameValues) {
  const { data, error, response } = await api.POST('/api/admin/games', { body });
  if (!data) throw new ApiError(response.status, error);
  return data;
}

/** El alta de un juego con sus preguntas (al menos 3). */
export function CreateGameForm() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const toast = useToast();
  const form = useForm<CreateGameValues>({
    resolver: zodResolver(createGameSchema),
    defaultValues: {
      name: '',
      description: '',
      imageUrl: '',
      genreIds: [],
      platformIds: [],
      questions: Array.from({ length: MIN_QUESTIONS_PER_GAME }, emptyQuestion),
    },
  });
  const questions = useFieldArray({ control: form.control, name: 'questions' });
  const { errors } = form.formState;

  const create = useMutation({
    mutationFn: createGame,
    onSuccess: async (game) => {
      await queryClient.invalidateQueries({ queryKey: GAMES_QUERY_KEY });
      toast.add({ title: 'Juego creado', description: `${game.name} ya está en el catálogo.` });
      // Next conserva el estado de las páginas visitadas: sin esto, la próxima alta arrancaría
      // con los datos de este juego.
      form.reset();
      router.push(ADMIN_GAMES_PATH);
    },
    onError: (error) => form.setError('root', { message: saveErrorMessage(error) }),
  });

  return (
    <form noValidate onSubmit={form.handleSubmit((values) => create.mutate(values))}>
      <FieldGroup>
        {/* Los campos compartidos conocen solo su parte del formulario. UseFormReturn no acepta
            formularios con campos de más, de ahí la conversión de tipos. */}
        <GameDataFields form={form as unknown as UseFormReturn<GameDataValues>} />

        <FieldSet>
          <FieldLegend>Preguntas</FieldLegend>
          {questions.fields.map((question, index) => (
            <QuestionFields
              key={question.id}
              form={form as unknown as UseFormReturn<QuestionsFormValues>}
              index={index}
              title={`Pregunta ${index + 1}`}
              actions={
                questions.fields.length > MIN_QUESTIONS_PER_GAME && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    aria-label={`Quitar la pregunta ${index + 1}`}
                    onClick={() => questions.remove(index)}
                  >
                    Quitar
                  </Button>
                )
              }
            />
          ))}
          <FieldError errors={[errors.questions?.root]} />
          <Button type="button" variant="outline" onClick={() => questions.append(emptyQuestion())}>
            Agregar pregunta
          </Button>
        </FieldSet>

        <FieldError errors={[errors.root]} />
        <Button type="submit" disabled={create.isPending}>
          Crear juego
        </Button>
      </FieldGroup>
    </form>
  );
}
