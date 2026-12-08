/** Listado fijo de géneros. "Otro" cubre lo que falte hasta que exista el ABM de la fase 2. */
export const GENRES = [
  'Acción',
  'Aventura',
  'RPG',
  'Estrategia',
  'Simulación',
  'Deportes',
  'Carreras',
  'Lucha',
  'Plataformas',
  'Shooter',
  'Puzle',
  'Terror',
  'Mundo abierto',
  'Roguelike',
  'Ritmo',
  'Party',
  'Otro',
] as const;

export type GenreName = (typeof GENRES)[number];
