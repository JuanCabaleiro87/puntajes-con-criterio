type TransformArgs = { value: unknown };

/** Quita los espacios de los extremos si el valor es texto; si no, lo deja para que lo rechace la validación. */
export const trim = ({ value }: TransformArgs): unknown =>
  typeof value === 'string' ? value.trim() : value;

/** Igual que `trim`, pero para cada elemento de un array. */
export const trimEach = ({ value }: TransformArgs): unknown =>
  Array.isArray(value)
    ? value.map((item: unknown) => (typeof item === 'string' ? item.trim() : item))
    : value;
