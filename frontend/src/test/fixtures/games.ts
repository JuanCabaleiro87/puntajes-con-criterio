import type { components } from '@/api/schema';

export type GameSummary = components['schemas']['GameSummaryDto'];
export type Game = components['schemas']['GameDto'];
export type GamePage = components['schemas']['GamePageDto'];

let sequence = 0;

/** Un juego del listado con datos válidos; cada llamada da un id distinto. */
export function gameSummary(overrides: Partial<GameSummary> = {}): GameSummary {
  sequence += 1;
  return {
    id: `00000000-0000-4000-8000-${String(sequence).padStart(12, '0')}`,
    name: `Juego ${sequence}`,
    year: 1995,
    imageUrl: `https://example.com/juego-${sequence}.jpg`,
    genres: [{ id: 3, name: 'RPG' }],
    platforms: [{ id: 6, name: 'SNES' }],
    averageScore: null,
    ratingCount: 0,
    ...overrides,
  };
}

/** El detalle de un juego: lo del listado más la descripción. */
export function gameDetail(overrides: Partial<Game> = {}): Game {
  return { ...gameSummary(), description: 'Una descripción breve.', ...overrides };
}

export function gamePage(items: GameSummary[], overrides: Partial<GamePage> = {}): GamePage {
  return { items, total: items.length, page: 1, pageSize: 20, ...overrides };
}
