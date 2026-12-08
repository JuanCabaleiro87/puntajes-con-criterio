export const GAME_NAME_MAX_LENGTH = 100;
export const GAME_DESCRIPTION_MAX_LENGTH = 300;
export const GAME_IMAGE_URL_MAX_LENGTH = 2048;
export const QUESTION_TEXT_MAX_LENGTH = 300;
export const QUESTION_OPTION_MAX_LENGTH = 150;
export const OPTIONS_PER_QUESTION = 4;
/** RN-03: un juego nunca tiene menos de 3 preguntas, para que el quiz pueda sortear 3. */
export const MIN_QUESTIONS_PER_GAME = 3;

/** Nombre sin espacios en los extremos y en minúsculas: se usa para ordenar y para la unicidad. */
export function normalizeGameName(name: string): string {
  return name.trim().toLowerCase();
}
