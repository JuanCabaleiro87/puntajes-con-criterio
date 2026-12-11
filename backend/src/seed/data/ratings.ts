/**
 * Usuarios de ejemplo: entran con la contraseña del usuario común (SEED_USER_PASSWORD). Califican
 * para que haya promedios en la demo y se pueda probar el anti review bombing, que pide 5
 * calificaciones publicadas.
 */
export const DEMO_USERNAMES = ['jugador2', 'jugador3', 'jugador4', 'jugador5', 'jugador6'];

/**
 * Calificaciones publicadas de los usuarios de ejemplo: el puntaje en la posición i es el de
 * `DEMO_USERNAMES[i]`. Promedios: Celeste 88,4, Hollow Knight 91,4 y Doom 80.
 */
export const DEMO_RATINGS = [
  { game: 'Celeste', scores: [88, 92, 85, 90, 87] },
  { game: 'Hollow Knight', scores: [95, 90, 93, 88, 91] },
  { game: 'Doom', scores: [80, 75, 85, 78, 82] },
];

/** La fecha de las calificaciones de ejemplo: fija, para que el seed no dependa del reloj. */
export const DEMO_RATED_AT = new Date('2026-12-01T12:00:00Z');
