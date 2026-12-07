import { validateEnv } from './env.validation.js';

const validEnv = {
  DATABASE_URL: 'postgresql://user:pass@localhost:5432/db',
  JWT_SECRET: 'a'.repeat(32),
};

describe('validateEnv', () => {
  it('acepta una configuración válida', () => {
    expect(validateEnv(validEnv)).toMatchObject(validEnv);
  });

  it('falla indicando la variable si falta JWT_SECRET', () => {
    const { JWT_SECRET: _omitted, ...env } = validEnv;

    expect(() => validateEnv(env)).toThrow(/JWT_SECRET/);
  });

  it('falla si JWT_SECRET tiene menos de 32 caracteres', () => {
    expect(() => validateEnv({ ...validEnv, JWT_SECRET: 'corto' })).toThrow(/JWT_SECRET/);
  });

  it('falla indicando la variable si falta DATABASE_URL', () => {
    const { DATABASE_URL: _omitted, ...env } = validEnv;

    expect(() => validateEnv(env)).toThrow(/DATABASE_URL/);
  });

  it('usa production solo si NODE_ENV lo dice', () => {
    expect(validateEnv(validEnv).NODE_ENV).toBe('development');
    expect(validateEnv({ ...validEnv, NODE_ENV: 'production' }).NODE_ENV).toBe('production');
  });
});
