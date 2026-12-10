/** La reseña tiene de 10 a 1000 caracteres, sin contar los espacios de los extremos. */
export const MIN_REVIEW_LENGTH = 10;
export const MAX_REVIEW_LENGTH = 1000;
export const REVIEW_LENGTH_MESSAGE = `La reseña tiene que tener entre ${MIN_REVIEW_LENGTH} y ${MAX_REVIEW_LENGTH} caracteres.`;

/** El motivo de un rechazo tiene de 10 a 500 caracteres. */
export const MIN_REASON_LENGTH = 10;
export const MAX_REASON_LENGTH = 500;
export const REASON_LENGTH_MESSAGE = `El motivo tiene que tener entre ${MIN_REASON_LENGTH} y ${MAX_REASON_LENGTH} caracteres.`;
