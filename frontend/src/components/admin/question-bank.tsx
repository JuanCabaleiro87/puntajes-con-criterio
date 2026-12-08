'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { api } from '@/api/client';
import { ApiError, HTTP_NOT_FOUND, saveErrorMessage, UNEXPECTED_ERROR_MESSAGE } from '@/api/errors';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { QuestionValues } from '@/lib/games/game-schema';
import { questionsQueryKey, useQuestions } from '@/lib/games/use-questions';
import { ConfirmDialog } from './confirm-dialog';
import { QuestionEditor } from './question-editor';

const NEW_QUESTION = 'nueva';

/** Lo que se está editando: una pregunta existente (por id), una nueva o nada. */
type Editing = string | null;

function useQuestionMutations(gameId: string, onSaved: () => void) {
  const queryClient = useQueryClient();
  const refresh = () => queryClient.invalidateQueries({ queryKey: questionsQueryKey(gameId) });
  const path = { gameId };

  const save = useMutation({
    mutationFn: async ({ id, body }: { id: string | null; body: QuestionValues }) => {
      const { data, error, response } = id
        ? await api.PUT('/api/admin/games/{gameId}/questions/{questionId}', {
            params: { path: { ...path, questionId: id } },
            body,
          })
        : await api.POST('/api/admin/games/{gameId}/questions', { params: { path }, body });
      if (!data) throw new ApiError(response.status, error);
      return data;
    },
    onSuccess: async () => {
      await refresh();
      onSaved();
    },
  });

  const remove = useMutation({
    mutationFn: async (questionId: string) => {
      const { error, response } = await api.DELETE(
        '/api/admin/games/{gameId}/questions/{questionId}',
        { params: { path: { ...path, questionId } } },
      );
      if (!response.ok) throw new ApiError(response.status, error);
    },
    onSuccess: refresh,
  });

  return { save, remove };
}

/** El banco de preguntas de un juego: listar, agregar, editar y borrar (sin bajar de 3). */
export function QuestionBank({ gameId }: { gameId: string }) {
  const { data: questions, isPending, error } = useQuestions(gameId);
  const [editing, setEditing] = useState<Editing>(null);
  const { save, remove } = useQuestionMutations(gameId, () => setEditing(null));

  const startEditing = (target: Editing) => {
    save.reset();
    setEditing(target);
  };

  const editor = (title: string, id: string | null, initial?: QuestionValues) => (
    <QuestionEditor
      title={title}
      initial={initial}
      pending={save.isPending}
      errorMessage={save.isError ? saveErrorMessage(save.error) : undefined}
      onSave={(body) => save.mutate({ id, body })}
      onCancel={() => startEditing(null)}
    />
  );

  if (isPending) return <p className="text-muted-foreground">Cargando preguntas…</p>;
  // Si el juego no existe, el aviso ya lo da el formulario de datos.
  if (error instanceof ApiError && error.status === HTTP_NOT_FOUND) return null;
  if (!questions) {
    return (
      <p role="alert" className="text-destructive">
        {UNEXPECTED_ERROR_MESSAGE}
      </p>
    );
  }

  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-2xl font-semibold tracking-tight">Preguntas</h2>
      {remove.isError && (
        <p role="alert" className="text-destructive">
          {saveErrorMessage(remove.error)}
        </p>
      )}
      <ol className="flex flex-col gap-3">
        {questions.map((question) => (
          <li key={question.id} data-question className="rounded-lg border p-4">
            {editing === question.id ? (
              editor('Editar pregunta', question.id, question)
            ) : (
              <div className="flex flex-col gap-2">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-medium">{question.text}</p>
                  <div className="flex shrink-0 gap-2">
                    <Button variant="outline" size="sm" onClick={() => startEditing(question.id)}>
                      Editar
                    </Button>
                    <ConfirmDialog
                      actionLabel="Borrar"
                      title="¿Borrar esta pregunta?"
                      description={question.text}
                      disabled={remove.isPending}
                      onConfirm={() => remove.mutate(question.id)}
                    />
                  </div>
                </div>
                <ul className="text-muted-foreground grid gap-1 text-sm sm:grid-cols-2">
                  {question.options.map((option, index) => (
                    <li key={option} className="flex items-center gap-2">
                      {option}
                      {index === question.correctOption && <Badge>Correcta</Badge>}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </li>
        ))}
      </ol>
      {editing === NEW_QUESTION ? (
        <div className="rounded-lg border p-4">{editor('Nueva pregunta', null)}</div>
      ) : (
        <div>
          <Button variant="outline" onClick={() => startEditing(NEW_QUESTION)}>
            Agregar pregunta
          </Button>
        </div>
      )}
    </section>
  );
}
