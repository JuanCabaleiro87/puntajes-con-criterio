'use client';

import { Controller, type UseFormReturn } from 'react-hook-form';
import { Field, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { GAME_DESCRIPTION_MAX_LENGTH, type GameDataValues } from '@/lib/games/game-schema';
import { useGenres, usePlatforms } from '@/lib/games/use-game-options';
import { OptionCheckboxes } from './option-checkboxes';

/** Los datos de un juego, compartidos por el alta y la edición. */
export function GameDataFields({ form }: { form: UseFormReturn<GameDataValues> }) {
  const { errors } = form.formState;
  const genres = useGenres();
  const platforms = usePlatforms();

  return (
    <>
      <Field data-invalid={!!errors.name}>
        <FieldLabel htmlFor="game-name">Nombre</FieldLabel>
        <Input id="game-name" aria-invalid={!!errors.name} {...form.register('name')} />
        <FieldError errors={[errors.name]} />
      </Field>
      <Field data-invalid={!!errors.year}>
        <FieldLabel htmlFor="game-year">Año</FieldLabel>
        <Input
          id="game-year"
          type="number"
          inputMode="numeric"
          aria-invalid={!!errors.year}
          {...form.register('year', { valueAsNumber: true })}
        />
        <FieldError errors={[errors.year]} />
      </Field>
      <Field data-invalid={!!errors.description}>
        <FieldLabel htmlFor="game-description">Descripción</FieldLabel>
        <Textarea
          id="game-description"
          maxLength={GAME_DESCRIPTION_MAX_LENGTH}
          aria-invalid={!!errors.description}
          {...form.register('description')}
        />
        <FieldError errors={[errors.description]} />
      </Field>
      <Field data-invalid={!!errors.imageUrl}>
        <FieldLabel htmlFor="game-image-url">URL de la imagen</FieldLabel>
        <Input
          id="game-image-url"
          type="url"
          placeholder="https://"
          aria-invalid={!!errors.imageUrl}
          {...form.register('imageUrl')}
        />
        <FieldError errors={[errors.imageUrl]} />
      </Field>
      <Controller
        control={form.control}
        name="genreIds"
        render={({ field, fieldState }) => (
          <OptionCheckboxes
            legend="Géneros"
            options={genres.data}
            value={field.value}
            onChange={field.onChange}
            error={fieldState.error?.message}
          />
        )}
      />
      <Controller
        control={form.control}
        name="platformIds"
        render={({ field, fieldState }) => (
          <OptionCheckboxes
            legend="Plataformas"
            options={platforms.data}
            value={field.value}
            onChange={field.onChange}
            error={fieldState.error?.message}
          />
        )}
      />
    </>
  );
}
