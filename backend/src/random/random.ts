/** Da enteros al azar. Se inyecta para que los tests puedan fijar el resultado del sorteo. */
export abstract class Random {
  /** Un entero entre 0 (incluido) y `maxExclusive` (excluido). */
  abstract int(maxExclusive: number): number;
}

export class CryptoRandom extends Random {
  int(_maxExclusive: number): number {
    throw new Error('Sin implementar');
  }
}

/** Devuelve una secuencia fija, para tests. */
export class SequenceRandom extends Random {
  constructor(private readonly values: readonly number[]) {
    super();
  }

  int(_maxExclusive: number): number {
    throw new Error(`Sin implementar: ${this.values.length}`);
  }
}
