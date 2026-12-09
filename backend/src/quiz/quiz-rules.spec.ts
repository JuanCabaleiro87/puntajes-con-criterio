import { SequenceRandom } from '../random/random.js';
import { cooldownEndsAt, drawQuiz, isCorrect, QUIZ_LENGTH } from './quiz-rules.js';

describe('drawQuiz', () => {
  const bank = ['a', 'b', 'c', 'd', 'e'];

  it('sortea 3 preguntas distintas y mezcla las opciones de cada una', () => {
    // Elegir: 4 → e, 0 → b, 2 → a. Mezclar (de la última opción a la segunda):
    // [3,2,1] deja el orden original, [0,1,1] lo invierte y [1,2,0] da [3,0,2,1].
    const random = new SequenceRandom([4, 0, 2, 3, 2, 1, 0, 1, 1, 1, 2, 0]);

    expect(drawQuiz(bank, random)).toEqual([
      { item: 'e', optionOrder: [0, 1, 2, 3] },
      { item: 'b', optionOrder: [3, 2, 1, 0] },
      { item: 'a', optionOrder: [3, 0, 2, 1] },
    ]);
  });

  it('con exactamente 3 preguntas salen las 3', () => {
    const random = new SequenceRandom([2, 1, 0, 3, 2, 1, 3, 2, 1, 3, 2, 1]);

    const items = drawQuiz(['a', 'b', 'c'], random).map(({ item }) => item);

    expect(items).toHaveLength(QUIZ_LENGTH);
    expect([...items].sort((x, y) => x.localeCompare(y))).toEqual(['a', 'b', 'c']);
  });

  it('no deja de sortear preguntas distintas con cualquier azar', () => {
    const items = drawQuiz(bank, { int: () => 0 }).map(({ item }) => item);

    expect(new Set(items).size).toBe(QUIZ_LENGTH);
  });

  it('falla con menos de 3 preguntas', () => {
    expect(() => drawQuiz(['a', 'b'], new SequenceRandom([]))).toThrow();
  });

  it('no modifica el banco que recibe', () => {
    const copy = [...bank];
    drawQuiz(bank, new SequenceRandom([4, 0, 2, 3, 2, 1, 0, 1, 1, 1, 2, 0]));

    expect(bank).toEqual(copy);
  });
});

describe('isCorrect', () => {
  // Se muestran las opciones originales 2, 0, 3 y 1, en ese orden.
  const optionOrder = [2, 0, 3, 1];

  it('es correcta si en la posición elegida quedó la opción correcta', () => {
    expect(isCorrect(optionOrder, 2, 3)).toBe(true);
  });

  it('es incorrecta si la posición elegida tiene otra opción', () => {
    expect(isCorrect(optionOrder, 3, 3)).toBe(false);
  });

  it('una posición fuera de rango nunca es correcta', () => {
    expect(isCorrect(optionOrder, 4, 3)).toBe(false);
  });
});

describe('cooldownEndsAt', () => {
  it('termina 7 días exactos (168 horas) después del fallo', () => {
    const failedAt = new Date('2026-03-25T22:30:00.000Z');

    expect(cooldownEndsAt(failedAt)).toEqual(new Date('2026-04-01T22:30:00.000Z'));
  });

  it('no modifica la fecha que recibe', () => {
    const failedAt = new Date('2026-03-25T22:30:00.000Z');
    cooldownEndsAt(failedAt);

    expect(failedAt).toEqual(new Date('2026-03-25T22:30:00.000Z'));
  });
});
