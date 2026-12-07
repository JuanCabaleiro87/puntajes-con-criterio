import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

/**
 * Apunta los tests e2e a la base de tests. Corre tanto en el globalSetup como en cada worker,
 * antes de que Nest lea la configuración (las variables ya definidas le ganan al .env).
 */
export function useTestDatabase(): string {
  const envFile = resolve(import.meta.dirname, '../../.env');
  if (existsSync(envFile)) {
    process.loadEnvFile(envFile);
  }

  const testUrl = process.env.DATABASE_URL_TEST;
  if (!testUrl) {
    throw new Error('Falta DATABASE_URL_TEST: los tests e2e nunca usan la base de desarrollo.');
  }

  process.env.DATABASE_URL = testUrl;
  process.env.NODE_ENV = 'test';
  return testUrl;
}
