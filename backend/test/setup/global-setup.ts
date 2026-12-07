import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { useTestDatabase } from './test-env.js';

const require = createRequire(import.meta.url);

/** Aplica las migraciones en la base de tests una vez, antes de todos los e2e. */
export default function setup(): void {
  const databaseUrl = useTestDatabase();
  // El CLI de Prisma se ejecuta con el mismo Node que corre los tests, sin depender del PATH.
  const prismaCli = require.resolve('prisma/build/index.js');
  execFileSync(process.execPath, [prismaCli, 'migrate', 'deploy'], {
    env: { ...process.env, DATABASE_URL: databaseUrl },
    stdio: 'inherit',
  });
}
