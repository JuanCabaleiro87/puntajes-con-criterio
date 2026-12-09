import type { Server } from 'node:http';
import type { INestApplication, Type } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AppModule } from '../../src/app.module.js';
import { configureApp } from '../../src/app.setup.js';
import { Clock, FixedClock } from '../../src/clock/clock.js';
import { PrismaService } from '../../src/prisma/prisma.service.js';
import { Random } from '../../src/random/random.js';

export interface TestApp {
  app: INestApplication<Server>;
  prisma: PrismaService;
  server: Server;
}

export interface TestAppOptions {
  /** Controllers que solo existen en el test. */
  controllers?: Type[];
  /** Fecha fija para el reloj de la app. Sin ella, usa la hora real. */
  now?: Date;
  /** Un reloj que el test controla (por ejemplo un AdjustableClock). Tiene prioridad sobre `now`. */
  clock?: Clock;
  /** Un generador aleatorio que el test controla (por ejemplo un SequenceRandom). */
  random?: Random;
}

/** Levanta la app completa como en main.ts. */
export async function createTestApp({
  controllers = [],
  now,
  clock,
  random,
}: TestAppOptions = {}): Promise<TestApp> {
  const builder = Test.createTestingModule({ imports: [AppModule], controllers });
  const fixedClock = now ? new FixedClock(now) : undefined;
  const testClock = clock ?? fixedClock;
  if (testClock) builder.overrideProvider(Clock).useValue(testClock);
  if (random) builder.overrideProvider(Random).useValue(random);
  const moduleRef = await builder.compile();

  const app = moduleRef.createNestApplication<INestApplication<Server>>();
  configureApp(app);
  await app.init();

  return { app, prisma: app.get(PrismaService), server: app.getHttpServer() };
}

/** Devuelve el header Set-Cookie de la sesión, o undefined si la respuesta no la setea. */
export function sessionCookie(headers: Record<string, unknown>): string | undefined {
  const setCookie = headers['set-cookie'];
  const cookies = Array.isArray(setCookie) ? (setCookie as string[]) : [];
  return cookies.find((cookie) => cookie.startsWith('session='));
}
