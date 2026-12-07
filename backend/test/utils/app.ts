import type { Server } from 'node:http';
import type { INestApplication, Type } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AppModule } from '../../src/app.module.js';
import { configureApp } from '../../src/app.setup.js';
import { PrismaService } from '../../src/prisma/prisma.service.js';

export interface TestApp {
  app: INestApplication<Server>;
  prisma: PrismaService;
  server: Server;
}

/** Levanta la app completa como en main.ts, con controllers extra opcionales solo para el test. */
export async function createTestApp(extraControllers: Type[] = []): Promise<TestApp> {
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
    controllers: extraControllers,
  }).compile();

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
