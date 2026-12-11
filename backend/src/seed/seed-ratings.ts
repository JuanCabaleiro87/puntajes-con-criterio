import type { PasswordHasher } from '../auth/password-hasher.js';
import type { PrismaClient } from '../generated/prisma/client.js';
import type { SeedEnv } from './seed-users.js';

/** Los usuarios de ejemplo y sus calificaciones publicadas. */
export async function seedRatings(
  _prisma: PrismaClient,
  _hasher: Pick<PasswordHasher, 'hash'>,
  _env: SeedEnv,
): Promise<void> {}
