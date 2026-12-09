import { randomInt } from 'node:crypto';

/** Da enteros al azar. Se inyecta para que los tests puedan fijar el resultado del sorteo. */
export abstract class Random {
  /** Un entero entre 0 (incluido) y `maxExclusive` (excluido). */
  abstract int(maxExclusive: number): number;
}

/** Azar criptográfico: el sorteo no se puede adivinar a partir de sorteos anteriores. */
export class CryptoRandom extends Random {
  int(maxExclusive: number): number {
    return randomInt(maxExclusive);
  }
}

/** Devuelve una secuencia fija, para tests. Falla si se termina o si un valor no entra en el rango. */
export class SequenceRandom extends Random {
  private next = 0;

  constructor(private readonly values: readonly number[]) {
    super();
  }

  int(maxExclusive: number): number {
    const value = this.values.at(this.next);
    if (value === undefined) throw new Error('Se terminó la secuencia de SequenceRandom.');
    if (value < 0 || value >= maxExclusive) {
      throw new Error(`SequenceRandom: ${value} no entra entre 0 y ${maxExclusive - 1}.`);
    }
    this.next += 1;
    return value;
  }
}
