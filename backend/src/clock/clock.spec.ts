import { AdjustableClock } from './clock.js';

describe('AdjustableClock', () => {
  it('da la fecha con la que se creó', () => {
    const clock = new AdjustableClock(new Date('2026-06-01T12:00:00Z'));

    expect(clock.now()).toEqual(new Date('2026-06-01T12:00:00Z'));
  });

  it('pasa a dar la fecha que se le fija con set', () => {
    const clock = new AdjustableClock(new Date('2026-06-01T12:00:00Z'));

    clock.set(new Date('2026-06-08T12:00:00Z'));

    expect(clock.now()).toEqual(new Date('2026-06-08T12:00:00Z'));
  });

  it('no deja que se modifique su fecha desde afuera', () => {
    const clock = new AdjustableClock(new Date('2026-06-01T12:00:00Z'));

    clock.now().setFullYear(2000);

    expect(clock.now()).toEqual(new Date('2026-06-01T12:00:00Z'));
  });
});
