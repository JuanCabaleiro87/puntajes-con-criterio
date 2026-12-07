import { existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module.js';
import { configureApp, createOpenApiDocument } from '../app.setup.js';

// Se ejecuta con `pnpm api:generate` desde la raíz. Compilado queda en dist/openapi/.
const BACKEND_ROOT = join(import.meta.dirname, '..', '..');
const ENV_FILE = join(BACKEND_ROOT, '.env');
const OUTPUT_FILE = join(BACKEND_ROOT, 'openapi.json');
const JSON_INDENT = 2;

if (existsSync(ENV_FILE)) process.loadEnvFile(ENV_FILE);

// Arma la app sin escuchar ni conectarse a la base: Prisma conecta recién en la primera consulta.
const app = await NestFactory.create(AppModule, { logger: ['error', 'warn'] });
configureApp(app);
await app.init();
writeFileSync(OUTPUT_FILE, `${JSON.stringify(createOpenApiDocument(app), null, JSON_INDENT)}\n`);
await app.close();
