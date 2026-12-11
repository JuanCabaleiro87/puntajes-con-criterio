import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { Logger } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { PasswordHasher } from '../auth/password-hasher.js';
import { PrismaClient } from '../generated/prisma/client.js';
import { seedCatalog } from './seed-catalog.js';
import { seedRatings } from './seed-ratings.js';
import { seedUsers } from './seed-users.js';

// Se ejecuta con `pnpm --filter backend db:seed`, que compila antes de correrlo.
const logger = new Logger('Seed');
// Compilado queda en dist/seed/, así que backend/.env está dos niveles arriba.
const ENV_FILE = join(import.meta.dirname, '..', '..', '.env');

async function seed(): Promise<void> {
  if (existsSync(ENV_FILE)) process.loadEnvFile(ENV_FILE);

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error('Falta la variable de entorno DATABASE_URL.');

  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
  const hasher = new PasswordHasher();
  try {
    await seedUsers(prisma, hasher, process.env);
    logger.log('Listo: los dos administradores y el usuario común, creados o ya existentes.');
    await seedCatalog(prisma);
    logger.log('Listo: géneros, plataformas y juegos de ejemplo cargados o ya existentes.');
    await seedRatings(prisma, hasher, process.env);
    logger.log(
      'Listo: los usuarios de ejemplo (jugador2 a jugador6) y sus calificaciones, creados o ya existentes.',
    );
  } finally {
    await prisma.$disconnect();
  }
}

try {
  await seed();
} catch (error) {
  logger.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
