import { type PrismaClient, Role } from '../generated/prisma/client.js';
import type { PasswordHasher } from '../auth/password-hasher.js';
import { normalizeUsername } from '../users/username.js';

export type SeedEnv = Record<string, string | undefined>;

const SEED_ACCOUNTS = [
  { role: Role.ADMIN, usernameVar: 'SEED_ADMIN_USERNAME', passwordVar: 'SEED_ADMIN_PASSWORD' },
  // Un segundo admin: nadie modera lo propio, así que uno revisa las reseñas del otro.
  { role: Role.ADMIN, usernameVar: 'SEED_ADMIN2_USERNAME', passwordVar: 'SEED_ADMIN2_PASSWORD' },
  { role: Role.USER, usernameVar: 'SEED_USER_USERNAME', passwordVar: 'SEED_USER_PASSWORD' },
] as const;

/** Lee las credenciales del seed y falla antes de escribir nada si falta alguna variable. */
function readAccounts(env: SeedEnv) {
  const missing = SEED_ACCOUNTS.flatMap(({ usernameVar, passwordVar }) => [
    usernameVar,
    passwordVar,
  ]).filter((name) => !env[name]);
  if (missing.length > 0) {
    throw new Error(`Faltan variables de entorno para el seed: ${missing.join(', ')}.`);
  }

  return SEED_ACCOUNTS.map(({ role, usernameVar, passwordVar }) => ({
    role,
    username: normalizeUsername(env[usernameVar] ?? ''),
    password: env[passwordVar] ?? '',
  }));
}

/**
 * Crea los dos administradores y el usuario común del seed a partir de las variables SEED_*.
 * Es idempotente: si la cuenta ya existe, solo le asegura el rol y no toca la contraseña.
 */
export async function seedUsers(
  prisma: Pick<PrismaClient, 'user'>,
  hasher: Pick<PasswordHasher, 'hash'>,
  env: SeedEnv,
): Promise<void> {
  for (const { role, username, password } of readAccounts(env)) {
    await prisma.user.upsert({
      where: { username },
      update: { role },
      create: { username, role, passwordHash: await hasher.hash(password) },
    });
  }
}
