/** Da la hora actual. Se inyecta para que los tests puedan fijarla en vez de esperar. */
export abstract class Clock {
  abstract now(): Date;
}

export class SystemClock extends Clock {
  now(): Date {
    return new Date();
  }
}

/** Reloj detenido en una fecha fija, para tests. */
export class FixedClock extends Clock {
  constructor(private readonly date: Date) {
    super();
  }

  now(): Date {
    return new Date(this.date);
  }
}

/** Reloj que el test puede mover con `set`, para simular que pasa el tiempo dentro de la misma app. */
export class AdjustableClock extends Clock {
  constructor(private date: Date) {
    super();
  }

  now(): Date {
    throw new Error(`Sin implementar: ${this.date.toISOString()}`);
  }

  set(_date: Date): void {
    throw new Error('Sin implementar');
  }
}
