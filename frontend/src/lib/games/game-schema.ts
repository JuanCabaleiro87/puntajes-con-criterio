import { z } from 'zod';

// Los mismos límites que valida el backend (backend/src/games/game-limits.ts).
export const GAME_NAME_MAX_LENGTH = 100;
export const GAME_DESCRIPTION_MAX_LENGTH = 300;
export const GAME_IMAGE_URL_MAX_LENGTH = 2048;
export const MIN_RELEASE_YEAR = 1970;
export const QUESTION_TEXT_MAX_LENGTH = 300;
export const QUESTION_OPTION_MAX_LENGTH = 150;
export const OPTIONS_PER_QUESTION = 4;
export const MIN_QUESTIONS_PER_GAME = 3;

const CORRECT_OPTION_MESSAGE = 'Marcá la opción correcta.';

function isHttpUrl(value: string): boolean {
  try {
    const { protocol } = new URL(value);
    return protocol === 'http:' || protocol === 'https:';
  } catch {
    return false;
  }
}

const option = z
  .string()
  .trim()
  .min(1, { error: 'Completá la opción.' })
  .max(QUESTION_OPTION_MAX_LENGTH, {
    error: `Cada opción puede tener hasta ${QUESTION_OPTION_MAX_LENGTH} caracteres.`,
  });

export const questionSchema = z.object({
  text: z
    .string()
    .trim()
    .min(1, { error: 'Escribí la pregunta.' })
    .max(QUESTION_TEXT_MAX_LENGTH, {
      error: `La pregunta puede tener hasta ${QUESTION_TEXT_MAX_LENGTH} caracteres.`,
    }),
  options: z
    .array(option)
    .length(OPTIONS_PER_QUESTION, {
      error: `Cada pregunta tiene ${OPTIONS_PER_QUESTION} opciones.`,
    })
    .superRefine((options, ctx) => {
      const seen = new Set<string>();
      options.forEach((value, index) => {
        const key = value.toLowerCase();
        if (key && seen.has(key)) {
          ctx.addIssue({
            code: 'custom',
            path: [index],
            message: 'Las opciones no se pueden repetir.',
          });
        }
        seen.add(key);
      });
    }),
  correctOption: z
    .number({ error: CORRECT_OPTION_MESSAGE })
    .int({ error: CORRECT_OPTION_MESSAGE })
    .min(0, { error: CORRECT_OPTION_MESSAGE })
    .max(OPTIONS_PER_QUESTION - 1, { error: CORRECT_OPTION_MESSAGE }),
});

export const gameDataSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, { error: 'Escribí el nombre del juego.' })
    .max(GAME_NAME_MAX_LENGTH, {
      error: `El nombre puede tener hasta ${GAME_NAME_MAX_LENGTH} caracteres.`,
    }),
  year: z
    .number({ error: 'Escribí el año de lanzamiento.' })
    .int({ error: 'El año tiene que ser un número entero.' })
    .min(MIN_RELEASE_YEAR, { error: `El año no puede ser anterior a ${MIN_RELEASE_YEAR}.` })
    .superRefine((year, ctx) => {
      // El año actual se calcula al validar, no al cargar el módulo.
      const currentYear = new Date().getFullYear();
      if (year > currentYear) {
        ctx.addIssue({
          code: 'custom',
          message: `El año no puede ser posterior a ${currentYear}.`,
        });
      }
    }),
  description: z
    .string()
    .trim()
    .min(1, { error: 'Escribí una descripción.' })
    .max(GAME_DESCRIPTION_MAX_LENGTH, {
      error: `La descripción puede tener hasta ${GAME_DESCRIPTION_MAX_LENGTH} caracteres.`,
    }),
  imageUrl: z
    .string()
    .trim()
    .max(GAME_IMAGE_URL_MAX_LENGTH, {
      error: `La URL puede tener hasta ${GAME_IMAGE_URL_MAX_LENGTH} caracteres.`,
    })
    .refine(isHttpUrl, { error: 'Pegá una URL http o https.' }),
  genreIds: z.array(z.number().int()).min(1, { error: 'Elegí al menos un género.' }),
  platformIds: z.array(z.number().int()).min(1, { error: 'Elegí al menos una plataforma.' }),
});

export const createGameSchema = gameDataSchema.extend({
  questions: z
    .array(questionSchema)
    .min(MIN_QUESTIONS_PER_GAME, { error: `Cargá al menos ${MIN_QUESTIONS_PER_GAME} preguntas.` }),
});

export type QuestionValues = z.infer<typeof questionSchema>;
export type GameDataValues = z.infer<typeof gameDataSchema>;
export type CreateGameValues = z.infer<typeof createGameSchema>;
