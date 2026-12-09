import { scoreLabel } from './score-label';

describe('scoreLabel', () => {
  it.each([
    [1, 'Injugable'],
    [30, 'Injugable'],
    [31, 'Jugable'],
    [50, 'Jugable'],
    [51, 'Cumple'],
    [65, 'Cumple'],
    [66, 'Bastante bien'],
    [80, 'Bastante bien'],
    [81, '¡Juegazo!'],
    [90, '¡Juegazo!'],
    [91, 'Memorable'],
    [95, 'Memorable'],
    [96, 'Revolucionó la industria'],
    [100, 'Revolucionó la industria'],
  ])('el puntaje %d es "%s"', (score, label) => {
    expect(scoreLabel(score)).toBe(label);
  });

  it.each([0, 101])('un puntaje fuera de rango (%d) es un error', (score) => {
    expect(() => scoreLabel(score)).toThrow(RangeError);
  });
});
