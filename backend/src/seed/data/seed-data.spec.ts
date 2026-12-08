import { validate } from 'class-validator';
import { plainToInstance } from 'class-transformer';
import { describe, expect, it } from 'vitest';
import { CreateGameDto } from '../../games/dto/game-input.dto.js';
import { isValidReleaseYear } from '../../games/release-year.js';
import { SEED_GAMES } from './games.js';
import { GENRES } from './genres.js';
import { PLATFORMS } from './platforms.js';

const SEED_DATE = new Date('2026-12-08T12:00:00Z');

describe('datos del seed', () => {
  it('incluye Otro y Otra en los listados, sin repetidos', () => {
    expect(GENRES).toContain('Otro');
    expect(PLATFORMS).toContain('Otra');
    expect(new Set(GENRES).size).toBe(GENRES.length);
    expect(new Set(PLATFORMS).size).toBe(PLATFORMS.length);
  });

  it('carga los 7 juegos de ejemplo', () => {
    expect(SEED_GAMES.map(({ name }) => name)).toEqual([
      'The Legend of Zelda: Ocarina of Time',
      'Doom',
      'Hollow Knight',
      'The Witcher 3: Wild Hunt',
      'Celeste',
      'Tetris',
      'Chrono Trigger',
    ]);
  });

  it.each(SEED_GAMES.map((game) => [game.name, game] as const))(
    '%s cumple las mismas reglas que un alta desde la API, con al menos 4 preguntas',
    async (_name, game) => {
      const dto = plainToInstance(CreateGameDto, {
        ...game,
        genreIds: game.genres.map((genre) => GENRES.indexOf(genre) + 1),
        platformIds: game.platforms.map((platform) => PLATFORMS.indexOf(platform) + 1),
      });

      expect(await validate(dto)).toEqual([]);
      expect(isValidReleaseYear(game.year, SEED_DATE)).toBe(true);
      expect(game.questions.length).toBeGreaterThanOrEqual(4);
    },
  );
});
