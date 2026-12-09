import { SequenceRandom } from '../random/random.js';
import { drawQuiz, QUIZ_LENGTH } from './quiz-rules.js';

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
