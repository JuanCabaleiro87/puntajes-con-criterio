import { existsSync } from 'node:fs';
import { defineConfig } from 'prisma/config';

// El CLI de Prisma no lee .env por su cuenta. La app lo hace con @nestjs/config.
if (existsSync('.env')) {
  process.loadEnvFile('.env');
}

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
  },
  datasource: {
    url: process.env.DATABASE_URL,
  },
});
