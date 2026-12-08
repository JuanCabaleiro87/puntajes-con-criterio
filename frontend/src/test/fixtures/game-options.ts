import { http, HttpResponse } from 'msw';

export const GENRES = [
  { id: 1, name: 'Acción' },
  { id: 3, name: 'RPG' },
  { id: 17, name: 'Otro' },
];

export const PLATFORMS = [
  { id: 1, name: 'PC' },
  { id: 6, name: 'SNES' },
  { id: 32, name: 'Otra' },
];

/** Handlers de MSW para los listados fijos que usa el formulario de juegos. */
export const gameOptionsHandlers = [
  http.get('/api/admin/genres', () => HttpResponse.json(GENRES)),
  http.get('/api/admin/platforms', () => HttpResponse.json(PLATFORMS)),
];
