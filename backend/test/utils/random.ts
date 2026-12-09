import { Random, SequenceRandom } from '../../src/random/random.js';

/** Azar que cada test programa con `script`, aunque la app se cree una sola vez por archivo. */
export class ScriptedRandom extends Random {
  private sequence = new SequenceRandom([]);

  script(values: readonly number[]): void {
    this.sequence = new SequenceRandom(values);
  }

  int(maxExclusive: number): number {
    return this.sequence.int(maxExclusive);
  }
}
