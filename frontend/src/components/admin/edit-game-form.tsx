'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { api } from '@/api/client';
import type { components } from '@/api/schema';
import { ApiError, HTTP_NOT_FOUND, saveErrorMessage, UNEXPECTED_ERROR_MESSAGE } from '@/api/errors';
import { Button } from '@/components/ui/button';
import { FieldError, FieldGroup } from '@/components/ui/field';
import { type GameDataValues, gameDataSchema } from '@/lib/games/game-schema';
import { GAMES_QUERY_KEY, gameQueryKey, useGame } from '@/lib/games/use-games';
import { GameDataFields } from './game-data-fields';

type Game = components['schemas']['GameDto'];

async function updateGame(id: string, body: GameDataValues) {
  const { data, error, response } = await api.PUT('/api/admin/games/{id}', {
    params: { path: { id } },
    body,
  });
  if (!data) throw new ApiError(response.status, error);
  return data;
}

const toFormValues = (game: Game): GameDataValues => ({
  name: game.name,
  year: game.year,
  description: game.description,
  imageUrl: game.imageUrl,
  genreIds: game.genres.map(({ id }) => id),
  platformIds: game.platforms.map(({ id }) => id),
});

function GameDataForm({ game }: { game: Game }) {
  const queryClient = useQueryClient();
  const form = useForm<GameDataValues>({
    resolver: zodResolver(gameDataSchema),
    defaultValues: toFormValues(game),
  });

  const save = useMutation({
    mutationFn: (values: GameDataValues) => updateGame(game.id, values),
    onSuccess: async (updated) => {
      queryClient.setQueryData(gameQueryKey(game.id), updated);
      await queryClient.invalidateQueries({ queryKey: GAMES_QUERY_KEY });
    },
    onError: (error) => form.setError('root', { message: saveErrorMessage(error) }),
  });

  return (
    <form noValidate onSubmit={form.handleSubmit((values) => save.mutate(values))}>
      <FieldGroup>
        <GameDataFields form={form} />
        <FieldError errors={[form.formState.errors.root]} />
        {save.isSuccess && (
          <p role="status" className="text-sm text-emerald-700">
            Cambios guardados.
          </p>
        )}
        <Button type="submit" disabled={save.isPending}>
          Guardar cambios
        </Button>
      </FieldGroup>
    </form>
  );
}

/** La edición de los datos de un juego. Las preguntas se editan aparte. */
export function EditGameForm({ id }: { id: string }) {
  const { data: game, isPending, error } = useGame(id);

  if (isPending) return <p className="text-muted-foreground">Cargando juego…</p>;
  if (error instanceof ApiError && error.status === HTTP_NOT_FOUND) {
    return <p className="text-muted-foreground">No encontramos ese juego.</p>;
  }
  if (!game) {
    return (
      <p role="alert" className="text-destructive">
        {UNEXPECTED_ERROR_MESSAGE}
      </p>
    );
  }
  // La key reinicia el formulario si cambia el juego que se edita.
  return <GameDataForm key={game.id} game={game} />;
}
