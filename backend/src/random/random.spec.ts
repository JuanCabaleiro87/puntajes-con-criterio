import { CryptoRandom, SequenceRandom } from './random.js';

describe('SequenceRandom', () => {
  it('devuelve los valores de la secuencia en orden', () => {
    const random = new SequenceRandom([2, 0, 1]);

    expect([random.int(3), random.int(3), random.int(2)]).toEqual([2, 0, 1]);
  });

  it('falla si un valor no entra en el rango pedido', () => {
    const random = new SequenceRandom([3]);

    expect(() => random.int(3)).toThrow();
  });

  it('falla si se termina la secuencia', () => {
    const random = new SequenceRandom([0]);
    random.int(1);

    expect(() => random.int(1)).toThrow();
  });
});

describe('CryptoRandom', () => {
  it('devuelve enteros entre 0 y el máximo, sin incluirlo', () => {
    const random = new CryptoRandom();

    for (let i = 0; i < 50; i++) {
      const value = random.int(4);
      expect(Number.isInteger(value)).toBe(true);
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(4);
    }
  });
});
