import type { Server } from 'node:http';
import type { INestApplication, Type } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AppModule } from '../../src/app.module.js';
import { configureApp } from '../../src/app.setup.js';
import { Clock, FixedClock } from '../../src/clock/clock.js';
import { PrismaService } from '../../src/prisma/prisma.service.js';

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
}

/** Levanta la app completa como en main.ts. */
export async function createTestApp({
  controllers = [],
  now,
}: TestAppOptions = {}): Promise<TestApp> {
  const builder = Test.createTestingModule({ imports: [AppModule], controllers });
  if (now) builder.overrideProvider(Clock).useValue(new FixedClock(now));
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
