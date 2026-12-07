import type { PrismaClient } from '../generated/prisma/client.js';
import type { PasswordHasher } from '../auth/password-hasher.js';

export type SeedEnv = Record<string, string | undefined>;

/** Crea el administrador y el usuario común del seed a partir de las variables SEED_*. */
export function seedUsers(
  _prisma: Pick<PrismaClient, 'user'>,
  _hasher: Pick<PasswordHasher, 'hash'>,
  _env: SeedEnv,
): Promise<void> {
  throw new Error('Sin implementar.');
}
