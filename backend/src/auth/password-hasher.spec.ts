import * as argon2 from 'argon2';
import { vi } from 'vitest';
import { PasswordHasher } from './password-hasher.js';

// En ESM no se puede espiar un export directamente: se envuelve el módulo conservando su implementación.
vi.mock('argon2', { spy: true });

describe('PasswordHasher', () => {
  const hasher = new PasswordHasher();

  beforeEach(() => {
    vi.mocked(argon2.verify).mockClear();
  });

  it('genera un hash argon2id distinto de la contraseña', async () => {
    const hash = await hasher.hash('una-clave-segura');

    expect(hash).not.toContain('una-clave-segura');
    expect(hash).toMatch(/^\$argon2id\$/);
  });

  it('verifica la contraseña correcta', async () => {
    const hash = await hasher.hash('una-clave-segura');

    await expect(hasher.verify('una-clave-segura', hash)).resolves.toBe(true);
  });

  it('rechaza una contraseña incorrecta', async () => {
    const hash = await hasher.hash('una-clave-segura');

    await expect(hasher.verify('otra-clave', hash)).resolves.toBe(false);
  });

  it('sin hash (usuario inexistente) igual verifica contra un hash de relleno y devuelve false', async () => {
    await expect(hasher.verify('una-clave-segura', undefined)).resolves.toBe(false);

    expect(argon2.verify).toHaveBeenCalledTimes(1);
  });
});
