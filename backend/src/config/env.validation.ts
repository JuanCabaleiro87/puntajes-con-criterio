export interface Env {
  NODE_ENV: 'development' | 'production' | 'test';
  DATABASE_URL: string;
  JWT_SECRET: string;
}

export function validateEnv(_config: Record<string, unknown>): Env {
  throw new Error('Sin implementar');
}
