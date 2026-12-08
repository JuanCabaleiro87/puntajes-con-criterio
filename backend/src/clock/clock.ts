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
